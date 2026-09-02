import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {Screen} from '../../components/common/Screen';
import {AppText} from '../../components/common/AppText';
import {OrderCard} from '../../components/cards/OrderCard';
import {ActiveOrderCard} from '../../components/cards/ActiveOrderCard';
import {EmptyState} from '../../components/feedback/EmptyState';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {
  activeOrder,
  availableOrders,
  FLOW_LABELS,
  selectBulk,
} from '../../store/selectors';
import type {FlowScreen} from '../../types';
import {colors} from '../../theme';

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

export function OrdersScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const bulk = selectBulk(state);
  const avail = availableOrders(state);
  const a = activeOrder(state);

  const resume = () => {
    const target =
      FLOW_ROUTE[(state.flowScreen as Exclude<FlowScreen, null>) || 'accept'];
    nav.navigate(target as never);
  };

  const openBulk = () => {
    if (state.bulkBatchStatus === 'assigned') {
      nav.navigate('BulkOverview');
    } else if (state.bulkBatchStatus === 'loading') {
      nav.navigate('BulkLoading');
    } else {
      nav.navigate('BulkActive');
    }
  };

  return (
    <Screen contentContainerStyle={styles.body}>
      <AppText style={styles.title}>Live Orders</AppText>
      <AppText style={styles.sub}>
        New assignments and deliveries in progress
      </AppText>

      {bulk.deliveryMode === 'bulk' && bulk.notDone && (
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
      )}

      {!!state.activeId && (
        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <AppText style={styles.sectionTitle}>Active Order</AppText>
            <View style={styles.countBadge}>
              <AppText style={styles.countBadgeText}>1</AppText>
            </View>
          </View>
          <ActiveOrderCard
            statusLabel={FLOW_LABELS[state.flowScreen || ''] || 'In progress'}
            num={a.num}
            deliver={a.deliver}
            meta={`${a.distance} · ${a.items} items · ₹${a.payout}`}
            onPress={resume}
          />
        </View>
      )}

      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <AppText style={styles.sectionTitle}>Available to Accept</AppText>
          <View style={styles.countBadge}>
            <AppText style={styles.countBadgeText}>{avail.length}</AppText>
          </View>
        </View>
        {avail.length > 0 ? (
          <View style={styles.list}>
            {avail.map(o => (
              <OrderCard
                key={o.id}
                order={o}
                onAccept={() => {
                  actions.acceptOrder(o.id);
                  nav.navigate('Accept');
                }}
              />
            ))}
          </View>
        ) : (
          <EmptyState
            title="No new orders right now"
            subtitle="New assignments will appear here."
          />
        )}
      </View>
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
  list: {gap: 12},
});
