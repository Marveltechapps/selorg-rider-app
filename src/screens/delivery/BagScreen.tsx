import React, {useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {AppText} from '../../components/common/AppText';
import {BackArrowIcon, BagIcon} from '../../components/common/Icons';
import {Checkbox} from '../../components/inputs/Checkbox';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {
  activeOrder,
  allItemsChecked,
  checkedCount,
} from '../../store/selectors';
import {orderApi} from '../../services/api/orderApi';
import {riderSocketService} from '../../services/realtime/riderSocketService';
import {colors} from '../../theme';

/** Rider-facing wording for the darkstore's preparation progress. */
const PREP_LABELS: Record<string, string> = {
  awaiting_picker: 'Waiting for a picker to start',
  picking: 'Store is picking your order…',
  packed: 'Packed — being moved to the rack',
  ready_for_pickup: 'Ready for pickup — collect your bag',
  handed_over: 'Handed over',
};

export function BagScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const a = activeOrder(state);
  const ordersRef = useRef(state.orders);
  ordersRef.current = state.orders;
  const items = state.bagItems;
  const done = checkedCount(state);
  const allDone = allItemsChecked(state);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  /** Live darkstore progress for this order, pushed from the HSD device. */
  const [prepStage, setPrepStage] = useState('');

  useEffect(() => {
    if (!a?.id) {
      return;
    }
    const onStage = (raw: unknown) => {
      const p = (raw ?? {}) as {orderId?: string; preparationStage?: string};
      // Socket rooms are per-hub, so ignore progress for other riders' orders.
      if (p.preparationStage && (!p.orderId || p.orderId === a.id)) {
        setPrepStage(p.preparationStage);
      }
    };
    const unsubs = [
      riderSocketService.on('order.picked', onStage),
      riderSocketService.on('order:status', onStage),
    ];
    const applyRack = (raw: unknown) => {
      const payload = (raw ?? {}) as {orderId?: string; dispatchBay?: string; rackCode?: string};
      const bay = String(payload.dispatchBay || payload.rackCode || '').trim();
      if (!bay || !a?.id || (payload.orderId && payload.orderId !== a.id)) {
        return;
      }
      actions.patch({
        orders: ordersRef.current.map(order =>
          order.id === a.id ? {...order, bay} : order,
        ),
      });
    };
    unsubs.push(
      riderSocketService.on('order.picked', applyRack),
      riderSocketService.on('order.handed_over', applyRack),
      riderSocketService.on('order:ready_for_dispatch', applyRack),
    );
    return () => unsubs.forEach(u => u());
  }, [a?.id, actions]);

  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!state.activeId) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const bagItems = await orderApi.getBagItems(state.activeId!);
        if (!cancelled) {
          actions.patch({bagItems});
        }
      } catch {
        if (!cancelled) {
          setError('Could not load bag items');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [state.activeId, actions]);

  async function handleConfirmPickup() {
    if (!state.activeId) {
      return;
    }
    setConfirming(true);
    setError('');
    try {
      const result = await orderApi.confirmPickup(state.activeId);
      if (result.ok) {
        actions.setFlow('nav');
        nav.navigate('Nav');
      } else {
        setError(result.error || 'Could not confirm pickup');
      }
    } catch {
      setError('Could not confirm pickup');
    } finally {
      setConfirming(false);
    }
  }

  if (!a) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={[styles.flex, styles.centered]}>
          <AppText style={styles.errorText}>No active order</AppText>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => nav.navigate('Main', {screen: 'Orders'})}
          hitSlop={10}>
          <BackArrowIcon size={20} color={colors.textSecondary} />
        </Pressable>
        <View>
          <AppText style={styles.title}>Verify & Collect</AppText>
          <AppText style={styles.sub}>
            {a.bay ? `${a.num} · ${a.bay}` : `${a.num} · Waiting for the rack`}
          </AppText>
        </View>
      </View>

      <ScrollView style={styles.flex} contentContainerStyle={styles.body}>
        {!!prepStage && (
          <View
            style={[
              styles.prepBanner,
              prepStage === 'ready_for_pickup' && styles.prepBannerReady,
            ]}>
            <AppText
              style={[
                styles.prepText,
                prepStage === 'ready_for_pickup' && styles.prepTextReady,
              ]}>
              {PREP_LABELS[prepStage] ?? prepStage}
            </AppText>
          </View>
        )}

        <View style={styles.bagBanner}>
          <View style={styles.bagIcon}>
            <BagIcon size={22} color={colors.white} />
          </View>
          <View style={styles.bagText}>
            <AppText style={styles.bagTitle}>Bag SG-{a.raw}-A</AppText>
            <AppText style={styles.bagSub}>
              Check each item before confirming
            </AppText>
          </View>
          <AppText style={styles.count}>
            {done}/{items.length}
          </AppText>
        </View>

        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : error && items.length === 0 ? (
          <View style={styles.centered}>
            <AppText style={styles.errorText}>{error}</AppText>
          </View>
        ) : (
          <View style={styles.list}>
            {items.map((it, i) => {
              const checked = !!state.checked[i];
              return (
                <Pressable
                  key={`${it.name}-${i}`}
                  onPress={() => actions.toggleItem(i)}
                  style={[
                    styles.row,
                    {
                      borderColor: checked
                        ? `rgba(${colors.primaryRgb},.3)`
                        : colors.neutralTile,
                      backgroundColor: checked
                        ? colors.primaryTint06
                        : colors.white,
                    },
                  ]}>
                  <Checkbox
                    checked={checked}
                    onToggle={() => actions.toggleItem(i)}
                    boxOnly
                  />
                  {it.image ? (
                    <Image source={{uri: it.image}} style={styles.itemImage} />
                  ) : (
                    <View style={styles.itemImage} />
                  )}
                  <View style={styles.rowText}>
                    <AppText style={styles.itemName}>{it.name}</AppText>
                    <AppText style={styles.itemQty}>{it.qty}</AppText>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
        {!!error && items.length > 0 && (
          <AppText style={styles.errorText}>{error}</AppText>
        )}
      </ScrollView>

      <View style={styles.footer}>
        {confirming ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <PrimaryButton
            label={
              !a.bay
                ? 'Waiting for the picker to place the bag'
                : allDone
                  ? 'Confirm Pickup'
                  : 'Check all items to continue'
            }
            onPress={handleConfirmPickup}
            disabled={!a.bay || !allDone || loading}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: colors.white},
  flex: {flex: 1},
  centered: {paddingVertical: 32, alignItems: 'center'},
  errorText: {
    fontWeight: '500',
    fontSize: 13,
    color: colors.danger,
    textAlign: 'center',
    marginTop: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  title: {fontWeight: '800', fontSize: 18, color: colors.ink},
  sub: {fontWeight: '400', fontSize: 12, color: colors.textMuted},
  body: {padding: 16},
  prepBanner: {
    backgroundColor: colors.fieldBg2,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12,
  },
  prepBannerReady: {
    backgroundColor: colors.primaryTint,
  },
  prepText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  prepTextReady: {
    color: colors.primary,
  },
  bagBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.primaryTint06,
    borderWidth: 1,
    borderColor: `rgba(${colors.primaryRgb},.16)`,
    borderRadius: 12,
    padding: 14,
  },
  bagIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bagText: {flex: 1},
  bagTitle: {fontWeight: '700', fontSize: 14, color: colors.ink},
  bagSub: {fontWeight: '400', fontSize: 12, color: colors.textMuted},
  count: {fontWeight: '800', fontSize: 15, color: colors.primary},
  list: {gap: 10, marginTop: 16},
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: 12,
    borderWidth: 1,
  },
  rowText: {flex: 1},
  itemImage: {width: 44, height: 44, borderRadius: 10, backgroundColor: colors.neutralTile},
  itemName: {fontWeight: '700', fontSize: 13, color: colors.ink},
  itemQty: {fontWeight: '400', fontSize: 11, color: colors.textMuted},
  footer: {padding: 16, borderTopWidth: 1, borderTopColor: colors.divider},
});
