import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {Screen} from '../../components/common/Screen';
import {AppText} from '../../components/common/AppText';
import {
  BoxIcon,
  CalendarIcon,
  ClockMiniIcon,
  BoxSmallIcon,
  ClockSmallIcon,
  CalendarSmallIcon,
} from '../../components/common/Icons';
import {StatCard} from '../../components/cards/StatCard';
import {Card} from '../../components/cards/Card';
import {GradientView} from '../../components/common/GradientView';
import {ProgressBar} from '../../components/feedback/ProgressBar';
import {ToggleSwitch} from '../../components/inputs/ToggleSwitch';
import {EmptyState} from '../../components/feedback/EmptyState';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {activeShiftLabel, selectBulk} from '../../store/selectors';
import {HOME_PERFORMANCE} from '../../mock';
import {colors, radius, shadow} from '../../theme';

export function HomeScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const bulk = selectBulk(state);
  const p = HOME_PERFORMANCE;
  const isBulk = bulk.deliveryMode === 'bulk';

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
      {/* header row */}
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <AppText style={styles.welcome}>Welcome back,</AppText>
          <AppText style={styles.name}>Arjun</AppText>
          <View style={styles.shiftChip}>
            <ClockMiniIcon />
            <AppText style={styles.shiftChipText}>
              {activeShiftLabel(state)}
            </AppText>
          </View>
          {isBulk && (
            <View style={styles.bulkChip}>
              <AppText style={styles.bulkChipIcon}>🚐</AppText>
              <AppText style={styles.bulkChipText}>
                {bulk.vehicleLabel} · {bulk.vehicleNo} · BULK DELIVERY
              </AppText>
            </View>
          )}
        </View>
        <View style={styles.toggleCol}>
          <ToggleSwitch
            size="lg"
            value={state.isOnline}
            onToggle={
              state.isOnline ? actions.goOffline : actions.openShiftSheet
            }
          />
          <AppText
            style={[
              styles.onlineLabel,
              {color: state.isOnline ? colors.primary : colors.textFaint},
            ]}>
            {state.isOnline ? 'Online' : 'Offline'}
          </AppText>
        </View>
      </View>

      {/* performance */}
      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <AppText style={styles.sectionTitle}>Today's Performance</AppText>
          <Pressable onPress={() => nav.navigate('Main', {screen: 'Earnings'})}>
            <AppText style={styles.link}>View Details ›</AppText>
          </Pressable>
        </View>
        <View style={styles.grid}>
          <StatCard
            style={styles.gridItem}
            iconBg={colors.primaryTint}
            icon={<AppText style={styles.rupeeIcon}>₹</AppText>}
            value={p.codCollected}
            label="COD Collected"
          />
          <StatCard
            style={styles.gridItem}
            iconBg={colors.infoBg}
            icon={<BoxSmallIcon />}
            value={p.ordersDelivered}
            label="Orders Delivered"
          />
          <StatCard
            style={styles.gridItem}
            iconBg={colors.purpleChipBg}
            icon={<ClockSmallIcon />}
            value={p.onlineHours}
            label="Online Hours"
          />
          <StatCard
            style={styles.gridItem}
            iconBg={colors.warnBg}
            icon={<CalendarSmallIcon />}
            value={p.slotsCompleted}
            label="Slots Completed"
          />
        </View>
      </View>

      {/* incentive */}
      <GradientView
        colors={['#4F39F6', '#9810FA']}
        angle={100}
        style={styles.incentive}>
        <View style={styles.incentiveTop}>
          <View>
            <AppText style={styles.incentiveKicker}>DAILY INCENTIVE</AppText>
            <AppText style={styles.incentiveTitle}>{p.incentiveTarget}</AppText>
          </View>
          <View style={styles.incentivePill}>
            <AppText style={styles.incentivePillText}>
              {p.incentiveEarned}
            </AppText>
          </View>
        </View>
        <View style={styles.incentiveBody}>
          <View style={styles.incentiveRow}>
            <AppText style={styles.incentiveRowText}>Progress</AppText>
            <AppText style={styles.incentiveRowText}>
              {p.incentiveProgressLabel}
            </AppText>
          </View>
          <ProgressBar percent={p.incentiveProgressPct} />
          <AppText style={styles.incentiveFoot}>{p.incentiveFootnote}</AppText>
        </View>
      </GradientView>

      {/* online CTA */}
      {state.isOnline && isBulk && bulk.notDone && (
        <GradientView
          colors={['#3730D6', '#4F39F6']}
          angle={120}
          style={styles.bulkCard}>
          <Pressable onPress={openBulk}>
            <View style={styles.bulkCardTop}>
              <View>
                <AppText style={styles.bulkCardKicker}>
                  ACTIVE BULK DELIVERY
                </AppText>
                <AppText style={styles.bulkCardTitle}>
                  Batch #{bulk.batchId}
                </AppText>
              </View>
              <View style={styles.bulkOrdersPill}>
                <AppText style={styles.bulkOrdersPillText}>
                  {bulk.total} orders
                </AppText>
              </View>
            </View>
            <View style={styles.bulkStats}>
              <BulkStat value={bulk.completed} label="Delivered" />
              <BulkStat value={bulk.remaining} label="Remaining" />
              <BulkStat value={bulk.failed} label="Failed" />
            </View>
            <ProgressBar
              percent={parseInt(bulk.progressPct, 10)}
              style={styles.bulkProgress}
            />
            <View style={styles.bulkCta}>
              <AppText style={styles.bulkCtaText}>
                {bulk.homeCardLabel} →
              </AppText>
            </View>
          </Pressable>
        </GradientView>
      )}

      {state.isOnline && !isBulk && (
        <Pressable
          onPress={() => nav.navigate('Main', {screen: 'Orders'})}
          style={styles.newOrders}>
          <View style={styles.newOrdersIcon}>
            <BoxIcon size={22} color={colors.primary} />
            <View style={styles.badge}>
              <AppText style={styles.badgeText}>2</AppText>
            </View>
          </View>
          <View style={styles.newOrdersText}>
            <AppText style={styles.newOrdersTitle}>
              2 new orders available
            </AppText>
            <AppText style={styles.newOrdersSub}>
              Tap to view and accept
            </AppText>
          </View>
          <AppText style={styles.chev}>›</AppText>
        </Pressable>
      )}

      {!state.isOnline && (
        <EmptyState
          title="You're currently offline"
          subtitle={
            'Turn on the toggle above to start\nreceiving delivery orders'
          }
        />
      )}

      {/* book slots */}
      <Card
        onPress={() => {
          actions.setPrev('home');
          nav.navigate('Shifts');
        }}
        padded={false}
        style={styles.bookRow}>
        <View style={styles.bookInner}>
          <View style={styles.bookLeft}>
            <View style={styles.bookIconTile}>
              <CalendarIcon />
            </View>
            <View>
              <AppText style={styles.bookTitle}>Book More Slots</AppText>
              <AppText style={styles.bookSub}>
                Schedule your upcoming shifts
              </AppText>
            </View>
          </View>
          <AppText style={styles.chevGrey}>›</AppText>
        </View>
      </Card>
    </Screen>
  );
}

function BulkStat({value, label}: {value: number; label: string}) {
  return (
    <View>
      <AppText style={styles.bulkStatValue}>{value}</AppText>
      <AppText style={styles.bulkStatLabel}>{label}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  body: {padding: 16, paddingBottom: 24, gap: 20},
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerLeft: {flexShrink: 1},
  welcome: {fontWeight: '400', fontSize: 12, color: colors.slate},
  name: {
    fontWeight: '800',
    fontSize: 22,
    color: colors.ink,
    letterSpacing: -0.4,
    marginTop: 2,
  },
  shiftChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    alignSelf: 'flex-start',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginTop: 8,
    ...shadow('sm'),
  },
  shiftChipText: {fontWeight: '700', fontSize: 12, color: colors.textSecondary},
  bulkChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: colors.bulkTint,
    borderWidth: 1,
    borderColor: colors.bulkBorder,
    borderRadius: 999,
    paddingVertical: 5,
    paddingHorizontal: 11,
    marginTop: 7,
  },
  bulkChipIcon: {fontSize: 11},
  bulkChipText: {fontWeight: '700', fontSize: 11, color: colors.bulk},
  toggleCol: {alignItems: 'center', gap: 5},
  onlineLabel: {fontWeight: '700', fontSize: 10},

  section: {gap: 12},
  sectionHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {fontWeight: '700', fontSize: 15, color: colors.ink},
  link: {fontWeight: '600', fontSize: 12, color: colors.primary},
  grid: {flexDirection: 'row', flexWrap: 'wrap', gap: 11},
  gridItem: {width: '47.6%'},
  rupeeIcon: {fontWeight: '800', fontSize: 15, color: colors.primary},

  incentive: {borderRadius: radius.lg, padding: 20, ...shadow('lg')},
  incentiveTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  incentiveKicker: {
    fontWeight: '600',
    fontSize: 11,
    color: colors.incentiveOnDark,
    letterSpacing: 0.6,
  },
  incentiveTitle: {
    fontWeight: '800',
    fontSize: 17,
    color: colors.white,
    marginTop: 3,
  },
  incentivePill: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 9,
    paddingVertical: 7,
    paddingHorizontal: 10,
  },
  incentivePillText: {fontWeight: '700', fontSize: 12, color: colors.white},
  incentiveBody: {marginTop: 16},
  incentiveRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 7,
  },
  incentiveRowText: {
    fontWeight: '400',
    fontSize: 12,
    color: colors.incentiveOnDark,
  },
  incentiveFoot: {
    fontWeight: '400',
    fontSize: 11,
    color: colors.incentiveOnDark2,
    marginTop: 7,
  },

  bulkCard: {borderRadius: radius.xl, padding: 18, ...shadow('lg')},
  bulkCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  bulkCardKicker: {
    fontWeight: '700',
    fontSize: 11,
    color: colors.bulkOnDark,
    letterSpacing: 0.6,
  },
  bulkCardTitle: {
    fontWeight: '800',
    fontSize: 17,
    color: colors.white,
    marginTop: 3,
  },
  bulkOrdersPill: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 9,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  bulkOrdersPillText: {fontWeight: '700', fontSize: 11, color: colors.white},
  bulkStats: {flexDirection: 'row', gap: 18, marginTop: 14},
  bulkStatValue: {fontWeight: '800', fontSize: 16, color: colors.white},
  bulkStatLabel: {fontWeight: '400', fontSize: 11, color: colors.bulkOnDark},
  bulkProgress: {marginTop: 14, height: 6},
  bulkCta: {
    marginTop: 14,
    height: 44,
    borderRadius: 999,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bulkCtaText: {fontWeight: '700', fontSize: 14, color: colors.bulk},

  newOrders: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radius.md,
    padding: 16,
    ...shadow('md'),
  },
  newOrdersIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.dangerBright,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {color: colors.white, fontWeight: '800', fontSize: 10},
  newOrdersText: {flex: 1},
  newOrdersTitle: {fontWeight: '700', fontSize: 14, color: colors.ink},
  newOrdersSub: {fontWeight: '400', fontSize: 12, color: colors.textMuted},
  chev: {fontWeight: '700', fontSize: 20, color: colors.primary},
  chevGrey: {fontWeight: '700', fontSize: 18, color: colors.textFaint},

  bookRow: {},
  bookInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
  },
  bookLeft: {flexDirection: 'row', alignItems: 'center', gap: 14},
  bookIconTile: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: colors.neutralTile,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bookTitle: {fontWeight: '700', fontSize: 14, color: colors.ink},
  bookSub: {fontWeight: '400', fontSize: 12, color: colors.textMuted},
});
