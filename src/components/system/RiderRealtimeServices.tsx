import {useCallback, useEffect, useRef} from 'react';
import {Alert, AppState, DeviceEventEmitter, type AppStateStatus} from 'react-native';
import {useRider} from '../../store/RiderContext';
import {
  setLocationContext,
  setLocationSharingEnabled,
  startLocationTracking,
  stopLocationTracking,
} from '../../services/location/locationTracker';
import {
  registerPushTokenIfAvailable,
  unregisterPushToken,
  getMessagingInstance,
  type RemoteMessage,
} from '../../services/push/pushService';
import notifee, {EventType} from '@notifee/react-native';
import {
  displayIncomingOrderAlert,
  dismissIncomingOrderAlert,
  ORDER_ACTION_ACCEPT,
  ORDER_ACTION_REJECT,
} from '../../services/background/orderAlertNotification';
import {
  startDutyService,
  stopDutyService,
  isDutyServiceActive,
} from '../../services/background/dutyService';
import {riderSocketService} from '../../services/realtime/riderSocketService';
import {getToken} from '../../services/api/client';
import {navigate, resetTo} from '../../navigation/navigationRef';
import {orderApi} from '../../services/api/orderApi';
import type {IncomingOrderPayload} from '../../types';
import {storageService, STORAGE_KEYS} from '../../services/storage/storageService';

const ORDER_TTL_MS = 30_000;

/** Normalize an FCM data payload or WS payload into IncomingOrderPayload. */
function normalizePayload(
  raw: Record<string, unknown>,
): IncomingOrderPayload | null {
  const orderId = String(raw.orderId ?? raw.order_id ?? '').trim();
  if (!orderId) {
    return null;
  }
  return {
    orderId,
    orderNum: String(raw.orderNum ?? raw.order_num ?? orderId),
    pickup: String(raw.pickup ?? raw.pickupName ?? raw.darkStore ?? ''),
    deliver: String(raw.deliver ?? raw.deliveryAddress ?? raw.address ?? ''),
    payout: Number(raw.payout ?? raw.earningAmount ?? 0),
    distance: String(raw.distance ?? raw.distanceKm ?? ''),
    pickupDistance: String(raw.pickupDistance ?? raw.pickupDistanceKm ?? ''),
    time: String(raw.time ?? raw.etaMinutes ?? ''),
    items: Number(raw.items ?? raw.itemCount ?? 0),
    expiresAt: Date.now() + ORDER_TTL_MS,
  };
}

/** Starts real GPS pings, push registration, and order socket after login. */
export function RiderRealtimeServices() {
  const {state, actions} = useRider();
  const stateRef = useRef(state);
  stateRef.current = state;

  // ─── Location tracking ───────────────────────────────────────────────────
  useEffect(() => {
    setLocationSharingEnabled(state.toggles.location);
    setLocationContext({
      orderId: state.activeId || undefined,
      batchId: state.bulkBatchId || undefined,
    });
    const shouldTrack =
      state.isAuthenticated &&
      state.accountStatus === 'approved' &&
      state.isOnline &&
      state.toggles.location;
    if (shouldTrack) {
      void startLocationTracking();
    } else {
      stopLocationTracking();
    }
    return () => stopLocationTracking();
  }, [
    state.isAuthenticated,
    state.accountStatus,
    state.isOnline,
    state.toggles.location,
    state.activeId,
    state.bulkBatchId,
  ]);

  // ─── Duty foreground service ─────────────────────────────────────────────
  // Reconciles the service with duty state. goOnline/goOffline start and stop
  // it directly; this covers the app being relaunched while already online,
  // losing approval, or logging out without toggling offline first.
  useEffect(() => {
    const shouldRun =
      state.isAuthenticated &&
      state.accountStatus === 'approved' &&
      state.isOnline;
    if (shouldRun && !isDutyServiceActive()) {
      void startDutyService();
    } else if (!shouldRun && isDutyServiceActive()) {
      void stopDutyService();
    }
  }, [state.isAuthenticated, state.accountStatus, state.isOnline]);

  // Stop the service when the component unmounts with the rider offline —
  // an orphaned "You're online" notification is worse than none.
  useEffect(() => {
    return () => {
      if (isDutyServiceActive()) {
        void stopDutyService();
      }
    };
  }, []);

  // ─── Notifee foreground events (alert actions) ───────────────────────────
  useEffect(() => {
    return notifee.onForegroundEvent(({type, detail}) => {
      const orderId = detail.notification?.data?.orderId;
      if (type === EventType.ACTION_PRESS) {
        void dismissIncomingOrderAlert();
        if (detail.pressAction?.id === ORDER_ACTION_REJECT && orderId) {
          void orderApi
            .cancel(String(orderId), 'rider_rejected')
            .catch(() => {});
          actions.dismissIncomingOrder();
        } else if (detail.pressAction?.id === ORDER_ACTION_ACCEPT) {
          // Accept is confirmed on IncomingOrderScreen so the rider still sees
          // the payout and addresses before committing.
          navigate('IncomingOrder');
        }
      } else if (type === EventType.PRESS) {
        void dismissIncomingOrderAlert();
        navigate('IncomingOrder');
      }
    });
    // `actions` is memoized with [] in RiderContext, so this runs once.
  }, [actions]);

  // The ongoing alert must not outlive the order it belongs to.
  useEffect(() => {
    if (!state.incomingOrder) {
      void dismissIncomingOrderAlert();
    }
  }, [state.incomingOrder]);

  // ─── Push token registration ─────────────────────────────────────────────
  // Register for ALL authenticated riders (including pending/docs_required) so
  // admin notifications (docs required, status updates) reach the rider's device.
  useEffect(() => {
    if (
      !state.isAuthenticated ||
      state.accountStatus === 'none' ||
      !state.toggles.push
    ) {
      return;
    }
    void registerPushTokenIfAvailable().then(result => {
      if (__DEV__) {
        console.log('[Push] token registration:', JSON.stringify(result));
      }
    });
  }, [state.isAuthenticated, state.accountStatus, state.toggles.push]);

  // ─── Unregister token on logout ───────────────────────────────────────────
  const wasAuthenticated = useRef(state.isAuthenticated);
  useEffect(() => {
    if (wasAuthenticated.current && !state.isAuthenticated) {
      void unregisterPushToken();
    }
    wasAuthenticated.current = state.isAuthenticated;
  }, [state.isAuthenticated]);

  // ─── WebSocket lifecycle ──────────────────────────────────────────────────
  useEffect(() => {
    // Connect for approved AND pending/docs_required riders so they receive
    // admin notifications (status change, docs required) via socket.
    if (!state.isAuthenticated || state.accountStatus === 'none') {
      riderSocketService.disconnect();
      return;
    }
    const hubKey = state.epHubId || state.obHub || undefined;
    riderSocketService.connect(getToken(), hubKey);
  }, [
    state.isAuthenticated,
    state.accountStatus,
    state.epHubId,
    state.obHub,
  ]);

  useEffect(() => {
    if (!state.isAuthenticated) {
      riderSocketService.disconnect();
    }
  }, [state.isAuthenticated]);

  // ─── Order event handler (deduplicates WS + FCM) ─────────────────────────
  const showOrder = useCallback((payload: IncomingOrderPayload) => {
    const s = stateRef.current;
    if (!s.isAuthenticated || !s.isOnline || s.isOnBreak) {
      return;
    }
    // DISMISS_INCOMING_ORDER dedup is in reducer; extra guard for expired orders.
    if (Date.now() > payload.expiresAt) {
      return;
    }
    actions.showIncomingOrder(payload);
    navigate('IncomingOrder');
    // The socket can deliver while the app is backgrounded but not yet frozen
    // (duty foreground service keeps it alive). Navigation alone is invisible
    // then, so raise the same full-screen alert the FCM path uses.
    if (AppState.currentState !== 'active') {
      void displayIncomingOrderAlert({
        orderId: payload.orderId,
        orderNum: payload.orderNum,
        pickup: payload.pickup,
        deliver: payload.deliver,
        payout: payload.payout,
        distance: payload.distance,
        pickupDistance: payload.pickupDistance,
      });
    }
  }, [actions]);

  // ─── WebSocket: order:assigned ────────────────────────────────────────────
  useEffect(() => {
    if (!state.isAuthenticated || state.accountStatus !== 'approved') {
      return;
    }

    const handleAssigned = (raw: unknown) => {
      const payload = normalizePayload(raw as Record<string, unknown>);
      if (payload) {
        showOrder(payload);
      }
    };

    const handleReconnect = () => {
      // Re-fetch any orders that arrived during the disconnect.
      if (!stateRef.current.isAuthenticated) {
        return;
      }
      void orderApi
        .listAvailable('all', stateRef.current.epHubId || stateRef.current.obHub)
        .then(orders => {
          // Keep whichever order the rider is working on; only adopt another
          // when they have none. A rider can hold several at once.
          const held = orders.filter(
            o =>
              o.assignedToMe ||
              o.riderStage === 'accepted' ||
              o.riderStage === 'at_store' ||
              o.riderStage === 'picked_up',
          );
          const current = stateRef.current.activeId;
          const assigned =
            held.find(o => o.id === current) ?? (current ? null : held[0]);
          if (assigned) {
            actions.patch({
              activeId: assigned.id,
              flowScreen: assigned.riderStage === 'picked_up' ? 'nav' : 'accept',
            });
          }
        })
        .catch(() => {});
    };

    const handleChatMessage = (raw: unknown) => {
      DeviceEventEmitter.emit('delivery:chat_message', raw);
    };
    const handleSupportChat = (raw: unknown) => {
      DeviceEventEmitter.emit('support:chat_message', raw);
    };

    /**
     * Another rider claimed an order we were offered. Drop the card and the
     * alert immediately rather than leaving a dead offer on screen until its
     * timer runs out.
     */
    const handleTaken = (raw: unknown) => {
      const orderId = String((raw as {orderId?: unknown})?.orderId ?? '').trim();
      if (!orderId) {
        return;
      }
      actions.dismissIncomingOrderById(orderId);
      void dismissIncomingOrderAlert();
    };

    /** Customer, rider, or 2-hour expiry cancelled a held order. */
    const handleOrderStatus = (raw: unknown) => {
      const p = (raw ?? {}) as {
        orderId?: unknown;
        riderStage?: unknown;
        status?: unknown;
        orderNum?: unknown;
        cause?: unknown;
      };
      const riderStage = String(p.riderStage ?? '').toLowerCase();
      const status = String(p.status ?? '').toLowerCase();
      if (riderStage !== 'cancelled' && status !== 'cancelled') {
        return;
      }
      const orderId = String(p.orderId ?? '').trim();
      if (!orderId) {
        return;
      }
      const cause = String(p.cause || 'customer');
      if (
        cause === 'rider' &&
        (stateRef.current.cancelStage === 'form' ||
          stateRef.current.cancelStage === 'done')
      ) {
        return;
      }
      const wasActive = stateRef.current.activeId === orderId;
      const wasIncoming =
        stateRef.current.incomingOrder?.orderId === orderId ||
        stateRef.current.incomingOrderQueue.some(o => o.orderId === orderId) ||
        Boolean(stateRef.current.flowByOrder[orderId]);
      if (!wasActive && !wasIncoming && stateRef.current.activeId !== orderId) {
        // Still clear if listed in open orders.
        if (!stateRef.current.orders.some(o => o.id === orderId)) {
          return;
        }
      }
      actions.clearCancelledOrder(orderId);
      void dismissIncomingOrderAlert();
      if (wasActive || wasIncoming) {
        const label = p.orderNum ? `Order ${String(p.orderNum)}` : 'This order';
        const message =
          cause === 'expiry'
            ? `${label} was cancelled because it was not delivered within 2 hours.`
            : cause === 'rider'
              ? `${label} was cancelled.`
              : `${label} was cancelled by the customer.`;
        Alert.alert('Order cancelled', message);
        if (wasActive) {
          resetTo('Main');
        }
      }
    };

    const unsubs = [
      riderSocketService.on('order:assigned', handleAssigned),
      riderSocketService.on('order:taken', handleTaken),
      riderSocketService.on('order:status', handleOrderStatus),
      riderSocketService.on('reconnect', handleReconnect),
      riderSocketService.on('chat:message', handleChatMessage),
      riderSocketService.on('support:chat', handleSupportChat),
    ];
    return () => unsubs.forEach(u => u());
  }, [state.isAuthenticated, state.accountStatus, actions, showOrder]);

  // ─── WebSocket: rider:docs_required (all authenticated riders) ────────────
  useEffect(() => {
    if (!state.isAuthenticated) {
      return;
    }
    const handleDocsRequired = (raw: unknown) => {
      const payload = (raw ?? {}) as {items?: string[]; body?: string; message?: string};
      actions.patch({
        accountStatus: 'docs_required',
        docsRequiredItems: Array.isArray(payload.items) ? payload.items : [],
        docsRequiredMessage: payload.body ?? payload.message ?? '',
      });
    };
    const handleApproved = () => {
      actions.patch({accountStatus: 'approved', accountRejected: false, onboarded: true});
    };
    const handleRejected = () => {
      actions.patch({accountStatus: 'none', accountRejected: true});
      resetTo('Rejected');
    };
    const handleStatusUpdate = (raw: unknown) => {
      const status = String((raw as {status?: unknown})?.status ?? '').toLowerCase();
      if (status === 'approved' || status === 'active' || status === 'application_approved') {
        handleApproved();
      } else if (status === 'rejected' || status === 'application_rejected') {
        handleRejected();
      } else if (
        status === 'suspended' ||
        status === 'inactive' ||
        status === 'blocked' ||
        status === 'deactivated'
      ) {
        // Stop duty locally; next API call returns ACCOUNT_SUSPENDED.
        actions.patch({isOnline: false, isOnBreak: false});
        void stopDutyService().catch(() => undefined);
        setLocationSharingEnabled(false);
      }
    };
    const unsubs = [
      riderSocketService.on('rider:docs_required', handleDocsRequired),
      riderSocketService.on('rider:application_approved', handleApproved),
      riderSocketService.on('rider:application_rejected', handleRejected),
      riderSocketService.on('rider:status_update', handleStatusUpdate),
    ];
    return () => unsubs.forEach(u => u());
  }, [state.isAuthenticated, actions]);

  // ─── AppState: re-fetch on foreground resume ──────────────────────────────
  useEffect(() => {
    const handleAppState = (nextState: AppStateStatus) => {
      if (nextState !== 'active') {
        return;
      }
      const s = stateRef.current;
      if (!s.isAuthenticated || s.accountStatus !== 'approved') {
        return;
      }
      // A reject tapped on the alert while backgrounded is only recorded to
      // storage there — the API call happens once the app is alive again.
      void storageService
        .get(STORAGE_KEYS.rejectedNotificationOrderId)
        .then(async rejectedId => {
          if (!rejectedId) {
            return;
          }
          await storageService.remove(STORAGE_KEYS.rejectedNotificationOrderId);
          await orderApi.cancel(rejectedId, 'rider_rejected').catch(() => {});
        });

      // Read any pending notification stored by the background handler.
      void storageService
        .get(STORAGE_KEYS.pendingNotificationOrderId)
        .then(async orderId => {
          if (!orderId) {
            return;
          }
          await storageService.remove(STORAGE_KEYS.pendingNotificationOrderId);
          // Re-fetch order status — don't trust stale payload.
          const detail = await orderApi.getOrderDetail(orderId).catch(() => null);
          if (!detail?.ok || !detail.data) {
            return;
          }
          const d = detail.data;
          const payload = normalizePayload({
            orderId,
            orderNum: d.num ?? orderId,
            pickup: typeof d.pickup === 'string' ? d.pickup : (d.pickup as {name?: string})?.name ?? '',
            deliver: typeof d.delivery === 'string' ? d.delivery : (d.delivery as {address?: string})?.address ?? d.deliver ?? '',
            payout: d.payout ?? 0,
            distance: d.distance ?? '',
            pickupDistance: d.pickupDistance ?? '',
            time: d.time ?? '',
            items: d.items ?? 0,
          });
          if (payload) {
            showOrder(payload);
          }
        });
    };
    const sub = AppState.addEventListener('change', handleAppState);
    return () => sub.remove();
  }, [showOrder]);

  // ─── FCM foreground message handler ──────────────────────────────────────
  useEffect(() => {
    if (!state.isAuthenticated || state.accountStatus !== 'approved') {
      return;
    }
    const messaging = getMessagingInstance();
    if (!messaging) {
      return;
    }
    const unsubscribe = messaging.onMessage(async (message: RemoteMessage) => {
      const data = message.data ?? {};
      if (data.type === 'order:taken' && data.orderId) {
        actions.dismissIncomingOrderById(String(data.orderId));
        void dismissIncomingOrderAlert();
        return;
      }
      if (
        (data.type === 'order:cancelled' ||
          data.riderStage === 'cancelled' ||
          data.status === 'cancelled') &&
        data.orderId
      ) {
        const orderId = String(data.orderId);
        const cause = String(data.cause || 'customer');
        if (
          cause === 'rider' &&
          (stateRef.current.cancelStage === 'form' ||
            stateRef.current.cancelStage === 'done')
        ) {
          return;
        }
        const wasActive = stateRef.current.activeId === orderId;
        actions.clearCancelledOrder(orderId);
        void dismissIncomingOrderAlert();
        if (wasActive) {
          const label = data.orderNum ? `Order ${String(data.orderNum)}` : 'This order';
          const message =
            cause === 'expiry'
              ? `${label} was cancelled because it was not delivered within 2 hours.`
              : cause === 'rider'
                ? `${label} was cancelled.`
                : `${label} was cancelled by the customer.`;
          Alert.alert('Order cancelled', message);
          resetTo('Main');
        }
        return;
      }
      if (data.type !== 'order:assigned') {
        return;
      }
      const payload = normalizePayload(data as Record<string, unknown>);
      if (payload) {
        showOrder(payload);
      }
    });
    return () => unsubscribe?.();
  }, [state.isAuthenticated, state.accountStatus, actions, showOrder]);

  // ─── FCM notification tap: background → foreground ───────────────────────
  useEffect(() => {
    const messaging = getMessagingInstance();
    if (!messaging) {
      return;
    }
    const unsubscribe = messaging.onNotificationOpenedApp(
      (message: RemoteMessage) => {
        const data = message.data ?? {};
        if (data.type !== 'order:assigned' || !data.orderId) {
          return;
        }
        // Defer until auth is confirmed (may be navigating from background).
        actions.setPendingNotificationOrderId(String(data.orderId));
      },
    );
    return () => unsubscribe?.();
  }, [actions]);

  return null;
}
