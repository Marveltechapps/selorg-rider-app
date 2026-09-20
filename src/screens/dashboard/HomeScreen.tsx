import React, {useCallback, useEffect, useState} from 'react';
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
import {Banner} from '../../components/feedback/Banner';
import {StatCard} from '../../components/cards/StatCard';
import {Card} from '../../components/cards/Card';
import {GradientView} from '../../components/common/GradientView';
import {ProgressBar} from '../../components/feedback/ProgressBar';
import {ToggleSwitch} from '../../components/inputs/ToggleSwitch';
import {EmptyState} from '../../components/feedback/EmptyState';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {activeShiftLabel, activeOrder, selectBulk} from '../../store/selectors';
import {profileApi} from '../../services/api/profileApi';
import {riderApi} from '../../services/api/riderApi';
import {normalizeVehicleType} from '../../constants/vehicles';
import {environment} from '../../config/environment';
import {dummyOrdersForHub} from '../../mock/orders';
import type {DashboardTodayDto, IncentiveTodayDto} from '../../types/api';
import {colors, radius, shadow} from '../../theme';

function firstName(full: string): string {
  const n = full.trim().split(/\s+/)[0];
  return n || 'Rider';
}

function fmtCod(v?: number): string {
  if (v == null) {
    return '—';
  }
  return `₹${v.toLocaleString('en-IN')}`;
}

function fmtStat(v?: number, fallback = '—'): string {
  if (v == null) {
    return fallback;
  }
  return String(v);
}

export function HomeScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const bulk = selectBulk(state);
  const activeOrd = activeOrder(state);

  const FLOW_SCREEN_MAP: Record<string, string> = {
    accept: 'Accept',
    travel: 'Travel',
    bag: 'Bag',
    nav: 'Nav',
    photo: 'Photo',
    complete: 'Complete',
  };
  const activeFlowTarget = state.flowScreen
    ? FLOW_SCREEN_MAP[state.flowScreen]
    : null;
  const isBulk = bulk.deliveryMode === 'bulk';
  const [dashboard, setDashboard] = useState<DashboardTodayDto | null>(null);
  const [incentive, setIncentive] = useState<IncentiveTodayDto | null>(null);
  const [homeError, setHomeError] = useState('');
  const [homeLoading, setHomeLoading] = useState(true);

  const loadHome = useCallback(async () => {
    setHomeLoading(true);
    setHomeError('');
    try {
      const [dashRes, profileRes, shifts, incentiveRes] = await Promise.all([
        riderApi.getDashboardToday(),
        profileApi.getProfile(),
        riderApi.getShifts().catch(() => [] as Awaited<ReturnType<typeof riderApi.getShifts>>),
        riderApi.getIncentiveToday(),
      ]);
      if (dashRes.ok && dashRes.data) {
        const dash = {...dashRes.data};
        if (environment.useMockData) {
          const hubId = profileRes.ok
            ? profileRes.data?.hub?.id
            : undefined;
          dash.availableOrdersCount = dummyOrdersForHub(
            hubId || state.epHubId || state.obHub,
          ).length;
        }
        setDashboard(dash);
      } else if (!dashRes.ok) {
        setHomeError(dashRes.error || 'Could not load dashboard');
        if (environment.useMockData) {
          const hubId = profileRes.ok
            ? profileRes.data?.hub?.id
            : undefined;
          setDashboard({
            date: new Date().toISOString().slice(0, 10),
            availableOrdersCount: dummyOrdersForHub(
              hubId || state.epHubId || state.obHub,
            ).length,
          });
        }
      }
      if (incentiveRes.ok && incentiveRes.data) {
        setIncentive(incentiveRes.data);
      }
      const patch: Partial<typeof state> = {shifts};
      if (profileRes.ok && profileRes.data) {
        if (profileRes.data.name) {
          patch.epName = profileRes.data.name;
        }
        if (profileRes.data.vehicle?.registrationNumber || profileRes.data.vehicle?.label) {
          patch.epVehicle =
            profileRes.data.vehicle.registrationNumber ||
            profileRes.data.vehicle.label ||
            '';
        }
        const synced = normalizeVehicleType(profileRes.data.vehicle?.type);
        if (synced) {
          patch.vehicleType = synced;
        }
        if (profileRes.data.hub?.id) {
          patch.epHubId = profileRes.data.hub.id;
        }
      }
      actions.patch(patch);
    } catch {
      setHomeError('Could not load dashboard');
    } finally {
      setHomeLoading(false);
    }
  }, [actions]);

  useEffect(() => {
    loadHome();
  }, [loadHome]);

  const availableCount = dashboard?.availableOrdersCount ?? 0;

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
          <AppText style={styles.name}>{firstName(state.epName)}</AppText>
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
          <Pressable
            onPress={() => nav.navigate('Notifications')}
            hitSlop={8}
            style={styles.bellBtn}>
            <AppText style={styles.bellGlyph}>🔔</AppText>
          </Pressable>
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
          {state.isOnline && (
            <Pressable
              onPress={actions.toggleBreak}
              style={[
                styles.breakBtn,
                state.isOnBreak && styles.breakBtnActive,
              ]}>
              <AppText
                style={[
                  styles.breakBtnText,
                  state.isOnBreak && styles.breakBtnTextActive,
                ]}>
                {state.isOnBreak ? '▶' : '⏸'}
              </AppText>
            </Pressable>
          )}
        </View>
      </View>

      {/* active delivery banner */}
      {!!activeFlowTarget && !!activeOrd && (
        <Pressable
          onPress={() => nav.navigate(activeFlowTarget as never)}
          style={styles.activeOrderBanner}>
          <View style={styles.activeOrderLeft}>
            <View style={styles.activeOrderDot} />
            <View>
              <AppText style={styles.activeOrderTitle}>
                Active delivery · {activeOrd.num}
              </AppText>
              <AppText style={styles.activeOrderSub}>
                {state.flowScreen === 'travel'
                  ? 'Heading to store'
                  : state.flowScreen === 'bag'
                  ? 'Picking up items'
                  : state.flowScreen === 'nav'
                  ? 'Out for delivery'
                  : state.flowScreen === 'photo'
                  ? 'Confirming delivery'
                  : state.flowScreen === 'complete'
                  ? 'Delivery complete'
                  : 'Order accepted'}
              </AppText>
            </View>
          </View>
          <AppText style={styles.activeOrderChev}>›</AppText>
        </Pressable>
      )}

      {/* break mode banner */}
      {state.isOnBreak && (
        <Banner
          tone="warning"
          icon="⏸"
          text="You're on a break — orders are paused. Tap ▶ to resume."
        />
      )}

      {/* performance */}
      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <AppText style={styles.sectionTitle}>Today's Performance</AppText>
          <Pressable onPress={() => nav.navigate('Main', {screen: 'Earnings'})}>
            <AppText style={styles.link}>View Details ›</AppText>
          </Pressable>
        </View>
        {!!homeError && (
          <Pressable onPress={() => void loadHome()}>
            <AppText style={styles.link}>{homeError} · Retry</AppText>
          </Pressable>
        )}
        {homeLoading && !dashboard ? (
          <AppText style={styles.link}>Loading today's stats…</AppText>
        ) : null}
        <View style={styles.grid}>
          <StatCard
            style={styles.gridItem}
            iconBg={colors.primaryTint}
            icon={<AppText style={styles.rupeeIcon}>₹</AppText>}
            value={fmtCod(dashboard?.codCollected)}
            label="COD Collected"
          />
          <StatCard
            style={styles.gridItem}
            iconBg={colors.infoBg}
            icon={<BoxSmallIcon />}
            value={fmtStat(dashboard?.ordersDelivered, '0')}
            label="Orders Delivered"
          />
          <StatCard
            style={styles.gridItem}
            iconBg={colors.purpleChipBg}
            icon={<ClockSmallIcon />}
            value={fmtStat(dashboard?.onlineHours, '0')}
            label="Online Hours"
          />
          <StatCard
            style={styles.gridItem}
            iconBg={colors.warnBg}
            icon={<CalendarSmallIcon />}
            value={fmtStat(dashboard?.slotsCompleted, '0')}
            label="Slots Completed"
          />
          {dashboard?.distanceKmToday != null && (
            <StatCard
              style={styles.gridItem}
              iconBg={colors.infoBg}
              icon={<AppText style={styles.kmIcon}>km</AppText>}
              value={`${dashboard.distanceKmToday.toFixed(1)}`}
              label="Distance Today"
            />
          )}
          {dashboard?.earningsPerHour != null && (
            <StatCard
              style={styles.gridItem}
              iconBg={colors.primaryTint}
              icon={<AppText style={styles.rupeeIcon}>₹</AppText>}
              value={`₹${dashboard.earningsPerHour.toFixed(0)}/hr`}
              label="Earnings/Hour"
            />
          )}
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
            <AppText style={styles.incentiveTitle}>
              {incentive?.title ?? '—'}
            </AppText>
          </View>
          <View style={styles.incentivePill}>
            <AppText style={styles.incentivePillText}>
              {incentive?.earnedAmount != null
                ? `₹${incentive.earnedAmount} earned`
                : '—'}
            </AppText>
          </View>
        </View>
        <View style={styles.incentiveBody}>
          <View style={styles.incentiveRow}>
            <AppText style={styles.incentiveRowText}>Progress</AppText>
            <AppText style={styles.incentiveRowText}>
              {incentive?.progressLabel ?? '—'}
            </AppText>
          </View>
          <ProgressBar percent={incentive?.progressPercent ?? 0} />
          <AppText style={styles.incentiveFoot}>
            {incentive?.footnote ?? ''}
          </AppText>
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

      {state.isOnline && !isBulk && availableCount > 0 && (
        <Pressable
          onPress={() => nav.navigate('Main', {screen: 'Orders'})}
          style={styles.newOrders}>
          <View style={styles.newOrdersIcon}>
            <BoxIcon size={22} color={colors.primary} />
            <View style={styles.badge}>
              <AppText style={styles.badgeText}>{availableCount}</AppText>
            </View>
          </View>
          <View style={styles.newOrdersText}>
            <AppText style={styles.newOrdersTitle}>
              {availableCount} new order{availableCount === 1 ? '' : 's'}{' '}
              available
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
  bellBtn: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  bellGlyph: {fontSize: 14},
  onlineLabel: {fontWeight: '700', fontSize: 10},
  activeOrderBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.ink,
    borderRadius: 14,
    padding: 14,
    ...shadow('md'),
  },
  activeOrderLeft: {flexDirection: 'row', alignItems: 'center', gap: 12},
  activeOrderDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#4ADE80',
  },
  activeOrderTitle: {fontWeight: '700', fontSize: 14, color: colors.white},
  activeOrderSub: {fontWeight: '400', fontSize: 12, color: 'rgba(255,255,255,0.6)', marginTop: 2},
  activeOrderChev: {fontWeight: '700', fontSize: 20, color: 'rgba(255,255,255,0.4)'},
  breakBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  breakBtnActive: {
    backgroundColor: '#FEF9C3',
    borderColor: '#FDE047',
  },
  breakBtnText: {fontWeight: '800', fontSize: 14, color: colors.textSecondary},
  breakBtnTextActive: {color: '#92400E'},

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
  kmIcon: {fontWeight: '800', fontSize: 11, color: colors.info},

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
