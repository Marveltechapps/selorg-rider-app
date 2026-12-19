import React, {useEffect, useRef, useState} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {SafeAreaView, useSafeAreaInsets} from 'react-native-safe-area-context';
import {AppText} from '../../components/common/AppText';
import {BackArrowIcon, BuildingIcon} from '../../components/common/Icons';
import {LiveMap} from '../../components/feedback/LiveMap';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {OutlineButton} from '../../components/buttons/OutlineButton';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {useHubDataVersion} from '../../hooks/useHubDataVersion';
import {activeOrder} from '../../store/selectors';
import {orderApi} from '../../services/api/orderApi';
import {profileApi} from '../../services/api/profileApi';
import {riderSocketService} from '../../services/realtime/riderSocketService';
import {
  applyDetailCoords,
  pickupDestination,
  pinFromHubs,
} from '../../utils/mapCoords';
import {openMapsNavigation} from '../../utils/openMaps';
import {geocodePlace} from '../../services/maps/directions';
import {colors} from '../../theme';

export function TravelScreen() {
  const nav = useAppNavigation();
  const insets = useSafeAreaInsets();
  const {state, actions} = useRider();
  const a = activeOrder(state);
  const ordersRef = useRef(state.orders);
  ordersRef.current = state.orders;
  const [destination, setDestination] = useState(
    () => pickupDestination(a, state.epHubId || state.obHub),
  );
  const [routeLabel, setRouteLabel] = useState<string | null>(null);
  const hubVersion = useHubDataVersion();

  useEffect(() => {
    const hubId = state.epHubId || state.obHub;
    const known = pickupDestination(a, hubId);
    if (known) {
      setDestination(known);
    }
    if (!a?.id) {
      return;
    }
    const orderId = a.id;
    const seed = a;
    let cancelled = false;
    (async () => {
      const detail = await orderApi.getOrderDetail(orderId);
      let enriched = seed;
      if (!cancelled && detail.ok && detail.data) {
        enriched = applyDetailCoords(seed, detail.data);
        actions.patch({
          orders: ordersRef.current.map(o =>
            o.id === orderId ? {...o, ...enriched} : o,
          ),
        });
      }
      let next = pickupDestination(enriched, hubId);
      if (!next && detail.ok && detail.data) {
        const pickup = detail.data.pickup;
        const label = [
          enriched.pickup,
          pickup && typeof pickup === 'object' ? pickup.address : '',
        ]
          .filter(Boolean)
          .join(', ');
        next = await geocodePlace(label || enriched.pickup || seed.pickup);
      }
      if (!next) {
        const hubs = await profileApi.listHubs();
        if (hubs.ok && Array.isArray(hubs.data)) {
          next = pinFromHubs(hubs.data, hubId, enriched.pickup);
        }
      }
      if (!cancelled && next) {
        setDestination(next);
      }
    })();
    return () => {
      cancelled = true;
    };
    // Intentionally depend on order id + hub only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a?.id, state.epHubId, state.obHub, hubVersion]);

  useEffect(() => {
    if (!a?.id) {
      return;
    }
    const applyRack = (raw: unknown) => {
      const payload = (raw ?? {}) as {orderId?: string; dispatchBay?: string; rackCode?: string};
      const bay = String(payload.dispatchBay || payload.rackCode || '').trim();
      if (!bay || (payload.orderId && payload.orderId !== a.id)) {
        return;
      }
      actions.patch({
        orders: ordersRef.current.map(order =>
          order.id === a.id ? {...order, bay} : order,
        ),
      });
    };
    const offs = [
      riderSocketService.on('order.picked', applyRack),
      riderSocketService.on('order.handed_over', applyRack),
      riderSocketService.on('order:ready_for_dispatch', applyRack),
    ];
    return () => offs.forEach(off => off());
  }, [a?.id, actions]);

  if (!a) {
    return (
      <SafeAreaView style={styles.safe} edges={['bottom']}>
        <View style={[styles.flex, styles.empty]}>
          <AppText style={styles.emptyText}>No active order</AppText>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <View style={styles.flex}>
        <LiveMap
          fill
          direction="toStore"
          destinationLabel="Store"
          accent={colors.primary}
          destination={destination}
          onRouteInfo={info => {
            if (info?.distanceText && info?.durationText) {
              setRouteLabel(`${info.distanceText} · ${info.durationText}`);
            }
          }}>
          <Pressable
            onPress={() => nav.navigate('Main', {screen: 'Orders'})}
            style={[styles.backBtn, {top: insets.top + 8}]}>
            <BackArrowIcon size={20} color={colors.textSecondary} />
          </Pressable>
          <View style={styles.floatCard}>
            <View style={styles.floatIcon}>
              <BuildingIcon size={20} color={colors.textSecondary} />
            </View>
            <View style={styles.floatText}>
              <AppText style={styles.floatTitle}>{a.pickup}</AppText>
              <AppText style={styles.floatSub}>
                {routeLabel ||
                  (a.time ? `${a.distance} · ${a.time}` : a.distance || '—')}
              </AppText>
            </View>
          </View>
        </LiveMap>

        <View style={styles.body}>
          <AppText style={styles.heading}>Heading to darkstore</AppText>
          <AppText style={styles.copy}>
            {a.bay ? (
              <>
                Collect the bag from <AppText style={styles.bay}>{a.bay}</AppText> once
                you reach the store.
              </>
            ) : (
              'Head to the darkstore. The rack number appears after the picker places the bag.'
            )}
          </AppText>
        </View>

        <View style={styles.footer}>
          <PrimaryButton
            label="I've Arrived at Store"
            onPress={() => {
              // Tell the darkstore the rider is waiting so the picker sees it
              // on the HSD device. Fire-and-forget: a failed ping must never
              // block the rider from moving on to collect the bag.
              if (a?.id) {
                void orderApi.markArrivedAtStore(a.id).catch(() => {});
              }
              actions.setFlow('bag');
              nav.navigate('Bag');
            }}
          />
          {destination && (
            <OutlineButton
              label="Navigate"
              height={44}
              borderRadius={999}
              onPress={() =>
                void openMapsNavigation({
                  latitude: destination.latitude,
                  longitude: destination.longitude,
                  label: a.pickup,
                })
              }
            />
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: colors.white},
  flex: {flex: 1},
  empty: {alignItems: 'center', justifyContent: 'center'},
  emptyText: {fontWeight: '600', fontSize: 14, color: colors.textMuted},
  backBtn: {
    position: 'absolute',
    left: 14,
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: {width: 0, height: 4},
    elevation: 4,
  },
  floatCard: {
    position: 'absolute',
    bottom: 14,
    left: 14,
    right: 14,
    backgroundColor: colors.white,
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 20,
    shadowOffset: {width: 0, height: 8},
    elevation: 6,
  },
  floatIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatText: {flex: 1},
  floatTitle: {fontWeight: '700', fontSize: 14, color: colors.ink},
  floatSub: {fontWeight: '400', fontSize: 12, color: colors.textMuted},
  body: {padding: 16},
  heading: {fontWeight: '800', fontSize: 18, color: colors.ink},
  copy: {
    fontWeight: '400',
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 4,
    lineHeight: 20,
  },
  bay: {fontWeight: '700', color: colors.ink},
  footer: {
    padding: 16,
    gap: 10,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
});
