import {useEffect, useRef} from 'react';
import {AppState, DeviceEventEmitter, type AppStateStatus} from 'react-native';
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
import {riderSocketService} from '../../services/realtime/riderSocketService';
import {getToken} from '../../services/api/client';
import {navigate} from '../../navigation/navigationRef';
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
  const showOrder = (payload: IncomingOrderPayload) => {
    if (!stateRef.current.isAuthenticated || !stateRef.current.isOnline) {
      return;
    }
    // DISMISS_INCOMING_ORDER dedup is in reducer; extra guard for expired orders.
    if (Date.now() > payload.expiresAt) {
      return;
    }
    actions.showIncomingOrder(payload);
    navigate('IncomingOrder');
  };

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
          const assigned = orders.find(
            o =>
              o.assignedToMe ||
              o.riderStage === 'accepted' ||
              o.riderStage === 'picked_up',
          );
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

    const unsubs = [
      riderSocketService.on('order:assigned', handleAssigned),
      riderSocketService.on('reconnect', handleReconnect),
      riderSocketService.on('chat:message', handleChatMessage),
    ];
    return () => unsubs.forEach(u => u());
  }, [state.isAuthenticated, state.accountStatus]);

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
    const unsub = riderSocketService.on('rider:docs_required', handleDocsRequired);
    return unsub;
  }, [state.isAuthenticated]);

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
  }, []);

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
      if (data.type !== 'order:assigned') {
        return;
      }
      const payload = normalizePayload(data as Record<string, unknown>);
      if (payload) {
        showOrder(payload);
      }
    });
    return () => unsubscribe?.();
  }, [state.isAuthenticated, state.accountStatus]);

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
  }, []);

  return null;
}
