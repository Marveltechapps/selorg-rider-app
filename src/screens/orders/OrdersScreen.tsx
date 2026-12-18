import React, {useCallback, useEffect, useRef, useState} from 'react';
import {ActivityIndicator, Alert, AppState, DeviceEventEmitter, Pressable, StyleSheet, View} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {Screen} from '../../components/common/Screen';
import {AppText} from '../../components/common/AppText';
import {OrderCard} from '../../components/cards/OrderCard';
import {ActiveOrderCard} from '../../components/cards/ActiveOrderCard';
import {EmptyState} from '../../components/feedback/EmptyState';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {
  acceptedOrders,
  availableOrders,
  deliveryMode,
  FLOW_LABELS,
  selectBulk,
} from '../../store/selectors';
import {orderApi} from '../../services/api/orderApi';
import {profileApi} from '../../services/api/profileApi';
import {riderApi} from '../../services/api/riderApi';
import {bulkApi} from '../../services/api/bulkApi';
import {riderSocketService} from '../../services/realtime/riderSocketService';
import {clearedOrderPatch} from '../../constants/vehicles';
import {getAppConfig} from '../../config/appConfig';
import type {BulkBatchStatus, FlowScreen} from '../../types';
import {colors} from '../../theme';
import {useResponsiveLayout} from '../../hooks/useResponsiveLayout';

const FLOW_ROUTE: Record<
  string,
  keyof import('../../types/navigation').RootStackParamList
> = {
  accept: 'Accept',
  travel: 'Travel',
  bag: 'Bag',
  nav: 'Nav',
  photo: 'Photo',
  complete: 'Complete',
};

function mapBulkStatus(status: string): BulkBatchStatus {
  const s = status.toLowerCase();
  if (s === 'loading') {
    return 'loading';
  }
  if (s === 'ready') {
    return 'ready';
  }
  if (s === 'dispatched' || s === 'in_transit') {
    return 'dispatched';
  }
  if (s === 'completed') {
    return 'completed';
  }
  return 'assigned';
}

export function OrdersScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const bulk = selectBulk(state);
  const isBulk = deliveryMode(state) === 'bulk';
  const avail = availableOrders(state);
  const mine = acceptedOrders(state);
  const layout = useResponsiveLayout();
  const wide = layout.columns >= 2;
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const prevVehicleRef = useRef(state.vehicleType);
  const expiryRefresh = useRef(false);

  const fetchOrders = useCallback(async () => {
    const mode = deliveryMode(stateRef.current);
    actions.patch({ordersLoading: true, ordersError: ''});
    try {
      if (mode === 'bulk') {
        // Bulk vehicles: never show normal available orders.
        actions.patch({orders: []});
        const batchResult = await bulkApi.getBatch(
          stateRef.current.bulkBatchId || undefined,
        );
        if (batchResult.ok && batchResult.data) {
          const batch = batchResult.data;
          actions.patch({
            bulkBatchId: batch.id,
            bulkOrders: bulkApi.mapOrders(batch),
            bulkBatchStatus: mapBulkStatus(batch.status),
            ordersLoading: false,
            ordersError: '',
          });
        } else {
          actions.patch({
            bulkBatchId: '',
            bulkOrders: [],
            ordersLoading: false,
            ordersError: batchResult.error || 'Could not load bulk orders',
          });
        }
        return;
      }

      // Standard vehicles: never show bulk batch data.
      actions.patch({
        bulkBatchId: '',
        bulkOrders: [],
        bulkBatchStatus: 'assigned',
      });
      let hubId = stateRef.current.epHubId || stateRef.current.obHub;
      if (!hubId) {
        const profileRes = await profileApi.getProfile();
        hubId = profileRes.ok ? profileRes.data?.hub?.id ?? null : null;
      }
      const orders = await orderApi.listAvailable('all', hubId);
      const prev = stateRef.current;
      // A rider can hold several orders. Keep whichever one they are working on
      // if it is still theirs; only fall back to another when it is gone.
      // Using `.find()` unconditionally used to re-point `activeId` at the
      // first accepted order on every refresh, hiding all the others.
      const held = orders.filter(
        o =>
          o.assignedToMe ||
          o.riderStage === 'accepted' ||
          o.riderStage === 'at_store' ||
          o.riderStage === 'picked_up',
      );
      const restored =
        held.find(o => o.id === prev.activeId) ?? held[0] ?? null;
      const restore: {
        activeId?: string | null;
        flowScreen?: FlowScreen;
      } = {};
      if (restored) {
        restore.activeId = restored.id;
        if (prev.activeId === restored.id && prev.flowScreen) {
          if (
            restored.riderStage === 'picked_up' &&
            (prev.flowScreen === 'accept' ||
              prev.flowScreen === 'travel' ||
              prev.flowScreen === 'bag')
          ) {
            restore.flowScreen = 'nav';
          }
        } else {
          restore.flowScreen =
            restored.riderStage === 'picked_up' ? 'nav' : 'accept';
        }
      } else if (prev.activeId && !orders.some(o => o.id === prev.activeId)) {
        restore.activeId = null;
        restore.flowScreen = null;
      }
      actions.patch({
        orders,
        ordersLoading: false,
        ordersError: '',
        ...(hubId ? {epHubId: hubId} : {}),
        ...restore,
      });
    } catch (e) {
      actions.patch({
        ordersLoading: false,
        ordersError:
          e instanceof Error ? e.message : 'Could not load orders',
      });
    }
  }, [actions]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', next => {
      if (next === 'active') {
        void fetchOrders();
      }
    });
    const refreshSub = DeviceEventEmitter.addListener('rider:orders_refresh', () => {
      void fetchOrders();
    });
    return () => {
      sub.remove();
      refreshSub.remove();
    };
  }, [fetchOrders]);

  const handleExpired = useCallback(() => {
    if (expiryRefresh.current) {
      return;
    }
    expiryRefresh.current = true;
    void fetchOrders().finally(() => {
      expiryRefresh.current = false;
    });
  }, [fetchOrders]);

  const requestCancel = (id: string, num: string) => {
    if (acceptingId) {
      return;
    }
    Alert.alert(
      'Cancel this order?',
      `${num} will be cancelled. The customer is notified, you are not paid for this delivery, and it will not be offered to another rider.`,
      [
        {text: 'Keep order', style: 'cancel'},
        {
          text: 'Cancel order',
          style: 'destructive',
          onPress: () => {
            if (stateRef.current.cancelStage === 'form') {
              return;
            }
            if (stateRef.current.activeId !== id) {
              actions.switchActiveOrder(id);
            }
            actions.openCancel();
          },
        },
      ],
    );
  };

  useFocusEffect(
    useCallback(() => {
      // Re-sync online flag before listing — backend demotes scope=all → mine
      // when PickerUser.isOnline is false, which produced empty available lists
      // while Home still showed a non-zero availableOrdersCount.
      void (async () => {
        try {
          const dashRes = await riderApi.getDashboardToday();
          if (dashRes.ok && typeof dashRes.data?.isOnline === 'boolean') {
            actions.patch({
              isOnline: dashRes.data.isOnline,
              ...(dashRes.data.isOnline ? {} : {isOnBreak: false}),
            });
          }
        } catch {
          // Keep local flag; fetchOrders still runs.
        }
        void fetchOrders();
      })();
      // Fallback poll (global 15s poll also runs in RiderRealtimeServices).
      const iv = setInterval(fetchOrders, 15000);
      const refresh = () => {
        void fetchOrders();
      };
      const offs = [
        riderSocketService.on('order:ready_for_dispatch', refresh),
        riderSocketService.on('order.handed_over', refresh),
        riderSocketService.on('order.hhd_scanned', refresh),
        riderSocketService.on('order.picked', refresh),
        riderSocketService.on('order:assigned', refresh),
        // Another rider claimed an open offer — drop it from Available immediately.
        riderSocketService.on('order:taken', refresh),
        riderSocketService.on('order:status', refresh),
        riderSocketService.on('reconnect', refresh),
      ];
      return () => {
        clearInterval(iv);
        offs.forEach(off => off());
      };
    }, [actions, fetchOrders]),
  );

  // Vehicle change: clear stale lists immediately, then reload for the new mode.
  useEffect(() => {
    if (prevVehicleRef.current === state.vehicleType) {
      return;
    }
    prevVehicleRef.current = state.vehicleType;
    actions.patch(clearedOrderPatch());
    fetchOrders();
  }, [state.vehicleType, actions, fetchOrders]);

  const resume = () => {
    const target =
      FLOW_ROUTE[(state.flowScreen as Exclude<FlowScreen, null>) || 'accept'];
    nav.navigate(target as never);
  };

  const openBulk = () => {
    if (state.bulkBatchStatus === 'assigned') {
      if (!getAppConfig().bulkDeliveryEnabled) {
        Alert.alert('Bulk delivery paused', 'Bulk delivery is temporarily unavailable. Please try again later.');
        return;
      }
      nav.navigate('BulkOverview');
    } else if (state.bulkBatchStatus === 'loading') {
      nav.navigate('BulkLoading');
    } else {
      nav.navigate('BulkActive');
    }
  };

  const handleAccept = async (id: string) => {
    if (acceptingId) {
      return;
    }
    setAcceptingId(id);
    actions.patch({ordersError: ''});
    try {
      const result = await orderApi.accept(id);
      if (result.ok) {
        actions.acceptOrder(id);
        nav.navigate('Accept');
      } else {
        const msg =
          result.appCode === 'ORDER_EXPIRED'
            ? 'This order expired (60-minute delivery window) and was cancelled.'
            : result.appCode === 'ORDER_ALREADY_ASSIGNED'
              ? 'Another rider has already accepted this order.'
            : result.error || 'Could not accept order';
        actions.patch({ordersError: msg});
        Alert.alert('Could not accept', msg);
        void fetchOrders();
      }
    } catch {
      const msg = 'Could not accept order';
      actions.patch({ordersError: msg});
      Alert.alert('Error', msg);
    } finally {
      setAcceptingId(null);
    }
  };

  return (
    <Screen contentContainerStyle={[styles.body, layout.isTablet && {paddingHorizontal: layout.horizontalPadding}]}>
      <AppText style={styles.title}>Live Orders</AppText>
      <AppText style={styles.sub}>
        {isBulk
          ? 'Bulk batch assignments for your Auto'
          : 'New assignments and deliveries in progress'}
      </AppText>
      {!isBulk && !state.isOnline && (
        <View style={styles.offlineBanner}>
          <AppText style={styles.offlineBannerText}>
            You are offline. Go online from Home to see available orders after
            HSD handoff.
          </AppText>
        </View>
      )}

      {isBulk ? (
        <>
          {state.ordersLoading ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator color={colors.primary} />
            </View>
          ) : state.ordersError ? (
            <EmptyState
              title="Could not load bulk orders"
              subtitle={state.ordersError}
            />
          ) : bulk.notDone && bulk.total > 0 ? (
            <Pressable onPress={openBulk} style={styles.bulkBanner}>
              <View style={styles.bulkBannerTop}>
                <AppText style={styles.bulkBannerKicker}>
                  BULK BATCH · #{bulk.batchId}
                </AppText>
                <AppText style={styles.bulkBannerLink}>
                  {bulk.homeCardLabel} ›
                </AppText>
              </View>
              <AppText style={styles.bulkBannerLine}>
                {bulk.completed} delivered · {bulk.remaining} remaining ·{' '}
                {bulk.failed} failed
              </AppText>
            </Pressable>
          ) : (
            <EmptyState
              title="No bulk orders right now"
              subtitle="New bulk batches will appear here."
            />
          )}
        </>
      ) : (
        <>
          {mine.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHead}>
                <AppText style={styles.sectionTitle}>
                  {mine.length > 1 ? 'Your Orders' : 'Active Order'}
                </AppText>
                <View style={styles.countBadge}>
                  <AppText style={styles.countBadgeText}>{mine.length}</AppText>
                </View>
              </View>
              {mine.length > 1 && (
                <AppText style={styles.multiHint}>
                  Tap an order to switch to it — your progress on each is kept.
                </AppText>
              )}
              <View style={wide ? styles.grid : styles.list}>
                {mine.map(o => {
                  const isActive = o.id === state.activeId;
                  return (
                    <View key={o.id} style={wide ? styles.gridItem : undefined}>
                    <ActiveOrderCard
                      isActive={isActive}
                      ctaLabel={
                        isActive ? undefined : 'Switch to this order →'
                      }
                      statusLabel={
                        isActive
                          ? FLOW_LABELS[state.flowScreen || ''] || 'In progress'
                          : FLOW_LABELS[
                              state.flowByOrder[o.id]?.flowScreen || ''
                            ] || 'Waiting'
                      }
                      num={o.num}
                      deliver={o.deliver}
                      meta={`${o.distance} · ${o.items} items · ₹${o.payout}`}
                      acceptedAt={o.acceptedAt}
                      deliveryDeadlineAt={o.deliveryDeadlineAt}
                      riderStage={o.riderStage}
                      onExpired={handleExpired}
                      onCancel={() => requestCancel(o.id, o.num)}
                      onPress={() => {
                        if (isActive) {
                          resume();
                        } else {
                          // Park the current order and pick this one up where
                          // the rider last left it.
                          actions.switchActiveOrder(o.id);
                        }
                      }}
                    />
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          <View style={styles.section}>
            <View style={styles.sectionHead}>
              <AppText style={styles.sectionTitle}>Available to Accept</AppText>
              <View style={styles.countBadge}>
                <AppText style={styles.countBadgeText}>{avail.length}</AppText>
              </View>
            </View>
            {state.ordersLoading ? (
              <View style={styles.loadingWrap}>
                <ActivityIndicator color={colors.primary} />
              </View>
            ) : state.ordersError ? (
              <EmptyState
                title="Could not load orders"
                subtitle={state.ordersError}
              />
            ) : avail.length > 0 ? (
              <View style={wide ? styles.grid : styles.list}>
                {avail.map(o => (
                  <View key={o.id} style={wide ? styles.gridItem : undefined}>
                    <OrderCard
                      order={o}
                      onAccept={() => handleAccept(o.id)}
                    />
                  </View>
                ))}
              </View>
            ) : (
              <EmptyState
                title="No new orders right now"
                subtitle="New assignments will appear here."
              />
            )}
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {padding: 16, paddingBottom: 24},
  title: {
    fontWeight: '800',
    fontSize: 22,
    color: colors.ink,
    letterSpacing: -0.4,
  },
  sub: {fontWeight: '400', fontSize: 13, color: colors.textMuted, marginTop: 2},
  bulkBanner: {
    backgroundColor: colors.bulkDark,
    borderRadius: 16,
    padding: 16,
    marginTop: 16,
  },
  bulkBannerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bulkBannerKicker: {
    fontWeight: '700',
    fontSize: 11,
    color: colors.bulkOnDark,
    letterSpacing: 0.6,
  },
  bulkBannerLink: {fontWeight: '700', fontSize: 12, color: colors.white},
  bulkBannerLine: {
    fontWeight: '700',
    fontSize: 13,
    color: colors.white,
    marginTop: 6,
  },
  section: {marginTop: 22},
  offlineBanner: {
    marginTop: 12,
    backgroundColor: '#FFF7ED',
    borderRadius: 12,
    padding: 12,
  },
  offlineBannerText: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: {fontWeight: '700', fontSize: 16, color: colors.ink},
  countBadge: {
    backgroundColor: colors.primaryTint,
    borderRadius: 6,
    paddingVertical: 2,
    paddingHorizontal: 8,
  },
  countBadgeText: {color: colors.primary, fontWeight: '700', fontSize: 11},
  loadingWrap: {paddingVertical: 32, alignItems: 'center'},
  multiHint: {
    fontSize: 12,
    color: colors.textMuted,
    marginBottom: 10,
  },
  list: {gap: 12},
  grid: {flexDirection: 'row', flexWrap: 'wrap', gap: 12},
  gridItem: {width: '48%', flexGrow: 1},
});
