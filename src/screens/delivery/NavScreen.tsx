import React, {useEffect, useState} from 'react';
import {brandConfig} from '../../brands';
import {Alert, Pressable, StyleSheet, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {AppText} from '../../components/common/AppText';
import {BackArrowIcon, ChatIcon, PhoneIcon, NoteIcon, MapPinIcon, MapIcon} from '../../components/common/Icons';
import {LiveMap} from '../../components/feedback/LiveMap';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {OutlineButton} from '../../components/buttons/OutlineButton';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {activeOrder} from '../../store/selectors';
import {orderApi} from '../../services/api/orderApi';
import {applyDetailCoords, deliverDestination} from '../../utils/mapCoords';
import {openDialer} from '../../utils/phone';
import {openMapsNavigation} from '../../utils/openMaps';
import {geocodePlace} from '../../services/maps/directions';
import {useMaskedCall} from '../../hooks/useMaskedCall';
import {getAppConfig} from '../../config/appConfig';
import {colors} from '../../theme';
import type {LatLng} from 'react-native-maps';

function toLatLng(
  point?: {latitude: number; longitude: number} | null,
): LatLng | null {
  if (
    !point ||
    !Number.isFinite(point.latitude) ||
    !Number.isFinite(point.longitude)
  ) {
    return null;
  }
  return {latitude: point.latitude, longitude: point.longitude};
}

export function NavScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const a = activeOrder(state);
  const {callState, requestCall} = useMaskedCall();
  const [destination, setDestination] = useState<LatLng | null>(
    toLatLng(a?.deliverCoords),
  );
  const [routeLabel, setRouteLabel] = useState<string | null>(null);

  useEffect(() => {
    setDestination(toLatLng(a?.deliverCoords));
    if (!a?.id) {
      return;
    }
    let cancelled = false;
    (async () => {
      const detail = await orderApi.getOrderDetail(a.id);
      if (cancelled || !detail.ok || !detail.data) {
        return;
      }
      const enriched = applyDetailCoords(a, detail.data);
      let drop = deliverDestination(enriched, detail.data);
      if (!drop) {
        const delivery = detail.data.delivery;
        const label =
          (delivery && typeof delivery === 'object' && delivery.address) ||
          detail.data.deliver ||
          enriched.deliver ||
          a.deliver;
        drop = label ? await geocodePlace(label) : null;
      }
      if (!cancelled && drop) {
        setDestination(drop);
      }
      const delivery = detail.data.delivery;
      const deliverLabel =
        (delivery && typeof delivery === 'object' && delivery.address) ||
        detail.data.deliver ||
        enriched.deliver ||
        a.deliver;
      actions.patch({
        orders: state.orders.map(o =>
          o.id === a.id
            ? {
                ...o,
                ...enriched,
                ...(deliverLabel ? {deliver: deliverLabel} : {}),
              }
            : o,
        ),
      });
    })();
    return () => {
      cancelled = true;
    };
    // Intentionally depend on order id only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a?.id]);

  if (!a) {
    return (
      <SafeAreaView style={styles.safe} edges={['bottom']}>
        <View style={[styles.flex, styles.empty]}>
          <AppText style={styles.emptyText}>No active order</AppText>
        </View>
      </SafeAreaView>
    );
  }

  const etaText =
    routeLabel ||
    (a.time ? `${a.distance} · ${a.time}` : a.distance || '—');

  const handleSOS = () => {
    Alert.alert(
      'Emergency SOS',
      `Call emergency services or ${brandConfig.name} support?`,
      [
        {text: 'Emergency (112)', style: 'destructive', onPress: () => { void openDialer('112'); }},
        {
          text: `${brandConfig.name} Support`,
          onPress: () => { void openDialer(getAppConfig().supportPhone); },
        },
        {text: 'Cancel', style: 'cancel'},
      ],
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <View style={styles.flex}>
        <LiveMap
          fill
          direction="toCustomer"
          destinationLabel="Customer"
          accent={colors.primaryText}
          destination={destination}
          onRouteInfo={info => {
            if (info?.distanceText && info?.durationText) {
              setRouteLabel(`${info.distanceText} · ${info.durationText}`);
            }
          }}>
          <Pressable
            onPress={() => nav.navigate('Main', {screen: 'Orders'})}
            style={styles.backBtn}>
            <BackArrowIcon size={20} color={colors.textSecondary} />
          </Pressable>
          <Pressable onPress={handleSOS} style={styles.sosBtn}>
            <AppText style={styles.sosBtnText}>SOS</AppText>
          </Pressable>
          <View style={styles.statusPill}>
            <AppText style={styles.statusPillText}>Out for delivery</AppText>
          </View>
          <View style={styles.floatCard}>
            {!!a.deliveryNote && (
              <View style={styles.instrBanner}>
                <NoteIcon size={14} color={colors.textSecondary} />
                <AppText style={styles.instrText} numberOfLines={2}>
                  {a.deliveryNote}
                </AppText>
              </View>
            )}
            <View style={styles.floatTop}>
              <View style={styles.floatIcon}>
                <MapPinIcon size={18} color={colors.primaryText} />
              </View>
              <View style={styles.floatText}>
                <AppText style={styles.floatTitle}>
                  {a.deliver || 'Delivery address'}
                </AppText>
                <AppText style={styles.floatSub}>{etaText}</AppText>
                {!!(a.customerName || a.customerMaskedPhone) && (
                  <AppText style={styles.maskedPhone}>
                    {a.customerName || ''}
                    {a.customerName && a.customerMaskedPhone ? ' · ' : ''}
                    {a.customerMaskedPhone || ''}
                  </AppText>
                )}
              </View>
            </View>
            <View style={styles.callRow}>
              <Pressable
                onPress={() => { void requestCall(a.id); }}
                disabled={callState === 'connecting'}
                style={[styles.callBtn, callState === 'connecting' && styles.callBtnBusy]}>
                <PhoneIcon size={15} color={callState === 'connecting' ? colors.textFaint : colors.primaryText} />
                <AppText style={[styles.callBtnText, callState === 'connecting' && styles.callBtnTextBusy]}>
                  {callState === 'connecting' ? 'Calling…' : 'Call'}
                </AppText>
              </Pressable>
              <Pressable
                onPress={() =>
                  nav.navigate('OrderChat', {
                    orderId: a.id,
                    customerName: a.customerName,
                  })
                }
                style={styles.callBtn}>
                <ChatIcon size={15} color={colors.primaryText} />
                <AppText style={styles.callBtnText}>Chat</AppText>
              </Pressable>
              {destination && (
                <Pressable
                  onPress={() => {
                    void openMapsNavigation({
                      latitude: destination.latitude,
                      longitude: destination.longitude,
                      label: a.deliver,
                    });
                  }}
                  style={styles.callBtn}>
                  <MapIcon size={15} color={colors.primaryText} />
                  <AppText style={styles.callBtnText}>Maps</AppText>
                </Pressable>
              )}
            </View>
          </View>
        </LiveMap>

        <View style={styles.footer}>
          <PrimaryButton
            label="I've Reached the Customer"
            onPress={() => {
              actions.setFlow('photo');
              nav.navigate('Photo');
            }}
          />
          <OutlineButton
            label="Cancel order"
            tone="danger"
            height={46}
            borderRadius={999}
            onPress={actions.openCancel}
          />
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
    top: 14,
    left: 14,
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
    elevation: 4,
  },
  statusPill: {
    position: 'absolute',
    top: 14,
    right: 14,
    backgroundColor: colors.primary,
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 14,
    zIndex: 2,
  },
  statusPillText: {fontWeight: '700', fontSize: 12, color: colors.onPrimary},
  floatCard: {
    position: 'absolute',
    bottom: 14,
    left: 14,
    right: 14,
    backgroundColor: colors.white,
    borderRadius: 14,
    padding: 14,
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 20,
    shadowOffset: {width: 0, height: 8},
  },
  floatTop: {flexDirection: 'row', alignItems: 'center', gap: 12},
  floatIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.infoBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatText: {flex: 1},
  floatTitle: {fontWeight: '700', fontSize: 14, color: colors.ink},
  floatSub: {fontWeight: '400', fontSize: 12, color: colors.textMuted},
  maskedPhone: {fontWeight: '600', fontSize: 11, color: colors.textSecondary, marginTop: 3},
  sosBtn: {
    position: 'absolute',
    top: 14,
    left: 62,
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
    elevation: 4,
  },
  sosBtnText: {fontWeight: '800', fontSize: 12, color: colors.white, letterSpacing: 0.6},
  instrBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: colors.warnBg,
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  instrText: {flex: 1, fontWeight: '500', fontSize: 12, color: colors.ink, lineHeight: 18},
  callRow: {flexDirection: 'row', gap: 10, marginTop: 12},
  callBtn: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    backgroundColor: colors.screen,
    borderWidth: 1,
    borderColor: colors.neutralTile,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  callBtnText: {fontWeight: '700', fontSize: 13, color: colors.primaryText},
  callBtnBusy: {opacity: 0.55},
  callBtnTextBusy: {color: colors.textFaint},
  footer: {
    padding: 16,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    gap: 10,
  },
});
