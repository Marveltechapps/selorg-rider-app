import React, {useCallback, useEffect, useRef, useState} from 'react';
import {Alert, Animated, Modal, Pressable, StyleSheet, View} from 'react-native';
import {
  checkBatteryOptimization,
  openBatteryOptimizationSettings,
} from '../../services/background/dutyService';
import {useFocusEffect} from '@react-navigation/native';
import {Screen} from '../../components/common/Screen';
import {AppText} from '../../components/common/AppText';
import {
  BoxIcon,
  BoxSmallIcon,
  ClockSmallIcon,
  VanIcon,
  BellIcon,
  WarningIcon,
  PauseIcon,
  PlayIcon,
} from '../../components/common/Icons';
import {Banner} from '../../components/feedback/Banner';
import {StatCard} from '../../components/cards/StatCard';
import {GradientView} from '../../components/common/GradientView';
import {ProgressBar} from '../../components/feedback/ProgressBar';
import {ToggleSwitch} from '../../components/inputs/ToggleSwitch';
import {EmptyState} from '../../components/feedback/EmptyState';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {activeOrder, selectBulk} from '../../store/selectors';
import {profileApi} from '../../services/api/profileApi';
import {riderApi} from '../../services/api/riderApi';
import {normalizeVehicleType} from '../../constants/vehicles';
import {environment} from '../../config/environment';
import {getAppConfig} from '../../config/appConfig';
import {dummyOrdersForHub} from '../../mock/orders';
import type {DashboardTodayDto, IncentiveTodayDto} from '../../types/api';
import {colors, radius, shadow} from '../../theme';
import {useT} from '../../i18n';
import {HubChangeBanner} from '../../components/hub/HubChangeBanner';
import {useResponsiveLayout} from '../../hooks/useResponsiveLayout';
import {brand} from '../../brand';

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

const ITEM_LABEL: Record<string, string> = {
  face_photo:   'Face Photo',
  aadhar_front: 'Aadhaar – Front',
  aadhar_back:  'Aadhaar – Back',
  pan_front:    'PAN Card – Front',
  pan_back:     'PAN Card – Back',
  dl:           'Driving Licence',
  rc:           'RC Book',
  ins:          'Vehicle Insurance',
  bank_details: 'Bank Account Details',
};

export function HomeScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const onHubChanged = useCallback((id: string) => {
    actions.patch({epHubId: id});
  }, [actions]);
  const t = useT();
  const layout = useResponsiveLayout();
  const wide = layout.columns >= 2;
  const statWidth = layout.columns >= 3 ? '31%' : '47.6%';
  const bulk = selectBulk(state);
  const activeOrd = activeOrder(state);

  // Docs-required modal — shows immediately when WS event arrives
  const [docsModalVisible, setDocsModalVisible] = useState(false);
  const slideAnim = useRef(new Animated.Value(300)).current;
  const prevDocsItems = useRef(state.docsRequiredItems);

  useEffect(() => {
    const arrived = (state.docsRequiredItems?.length ?? 0) > 0 &&
      state.docsRequiredItems !== prevDocsItems.current;
    prevDocsItems.current = state.docsRequiredItems;
    if (arrived) {
      setDocsModalVisible(true);
      Animated.spring(slideAnim, {toValue: 0, useNativeDriver: true, tension: 65, friction: 10}).start();
    }
  }, [state.docsRequiredItems, slideAnim]);

  // Also show the modal if status is docs_required and items exist (e.g. after app reopen)
  useEffect(() => {
    if (state.accountStatus === 'docs_required' && (state.docsRequiredItems?.length ?? 0) > 0 && !docsModalVisible) {
      setDocsModalVisible(true);
      Animated.spring(slideAnim, {toValue: 0, useNativeDriver: true, tension: 65, friction: 10}).start();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function dismissDocsModal() {
    Animated.timing(slideAnim, {toValue: 300, duration: 220, useNativeDriver: true}).start(() => {
      setDocsModalVisible(false);
    });
  }

  function goReupload() {
    dismissDocsModal();
    setTimeout(() => nav.navigate('ReuploadDocs'), 250);
  }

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
  /** True while the rider is online but the OS may freeze the app in the background. */
  const [batteryRestricted, setBatteryRestricted] = useState(false);

  // Timestamp of the rider's last manual toggle. `state.isOnline` lives only in
  // memory, so a reload silently reset it to false while the backend still had
  // the rider online — Home then used the server's order count and Orders used
  // the stale local flag, which is why Home showed "2 new orders" and the Orders
  // tab showed "0 available" plus a bogus "You are offline" banner. We re-sync
  // from the dashboard payload, ignoring it if the rider toggled mid-flight.
  const lastToggleAtRef = useRef(0);
  const savedHubRef = useRef(state.epHubId || state.obHub);
  savedHubRef.current = state.epHubId || state.obHub;

  const loadHome = useCallback(async () => {
    const startedAt = Date.now();
    setHomeLoading(true);
    setHomeError('');
    try {
      const [dashRes, profileRes, incentiveRes] = await Promise.all([
        riderApi.getDashboardToday(),
        profileApi.getProfile(),
        riderApi.getIncentiveToday(),
      ]);
      if (dashRes.ok && dashRes.data) {
        const dash = {...dashRes.data};
        if (environment.useMockData) {
          const hubId = profileRes.ok
            ? profileRes.data?.hub?.id
            : undefined;
          dash.availableOrdersCount = dummyOrdersForHub(
            hubId || savedHubRef.current,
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
              hubId || savedHubRef.current,
            ).length,
          });
        }
      }
      if (incentiveRes.ok && incentiveRes.data) {
        setIncentive(incentiveRes.data);
      }
      const patch: Partial<typeof state> = {};
      if (
        dashRes.ok &&
        typeof dashRes.data?.isOnline === 'boolean' &&
        lastToggleAtRef.current < startedAt
      ) {
        patch.isOnline = dashRes.data.isOnline;
        if (!dashRes.data.isOnline) {
          patch.isOnBreak = false;
        }
      }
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

  // Re-sync on focus so returning from the delivery flow cannot leave Home and
  // the Orders tab disagreeing about whether the rider is online.
  useFocusEffect(
    useCallback(() => {
      loadHome();
    }, [loadHome]),
  );

  const availableCount = dashboard?.availableOrdersCount ?? 0;

  // Stamped before the await so an in-flight loadHome cannot overwrite the
  // rider's deliberate toggle with the server's pre-toggle value.
  const toggleOnline = useCallback(async () => {
    lastToggleAtRef.current = Date.now();
    if (state.isOnline) {
      const result = await actions.goOffline();
      if (!result.ok) {
        Alert.alert("Couldn't go offline", result.error || "Couldn't go offline, try again");
      }
      return;
    }
    if (state.accountStatus === 'pending') {
      Alert.alert(
        'Application under review',
        'You can go online once your application is approved.',
        [
          {text: 'OK', style: 'cancel'},
          {text: 'View status', onPress: () => nav.navigate('Pending')},
        ],
      );
      return;
    }
    const onlineResult = await actions.goOnline();
    if (!onlineResult.ok) {
      Alert.alert(
        "Couldn't go online",
        onlineResult.error || "Couldn't go online. Try again.",
      );
      return;
    }
    // Measured on a Samsung device: with battery optimisation ON, a
    // high-priority FCM push does NOT arrive while the phone is in deep Doze.
    // The rider stays "online" server-side and silently receives nothing, so
    // this is asked on every go-online until it is actually granted.
    const optimised = await checkBatteryOptimization();
    setBatteryRestricted(optimised);
    if (optimised) {
      Alert.alert(
        'Allow background running',
        `Your phone is set to stop ${brand.appName} in the background. While the screen is off you will NOT receive new orders. Turn battery optimisation off for this app to keep getting orders.`,
        [
          {text: 'Not now', style: 'cancel'},
          {
            text: 'Fix it',
            onPress: () => { void openBatteryOptimizationSettings(); },
          },
        ],
      );
    }
  }, [state.isOnline, state.accountStatus, actions, nav]);

  // Keep the warning banner honest after the rider returns from Settings.
  useFocusEffect(
    useCallback(() => {
      if (!state.isOnline) {
        setBatteryRestricted(false);
        return;
      }
      void checkBatteryOptimization().then(setBatteryRestricted);
    }, [state.isOnline]),
  );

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

  return (
    <Screen contentContainerStyle={[styles.body, layout.isTablet && {paddingHorizontal: layout.horizontalPadding}]}>
      {/* header row */}
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <AppText style={styles.welcome}>Welcome back,</AppText>
          <AppText style={styles.name}>{firstName(state.epName)}</AppText>
          {isBulk && (
            <View style={styles.bulkChip}>
              <VanIcon size={12} color={colors.bulk} />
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
            <BellIcon size={14} color={colors.ink} />
          </Pressable>
          <View style={styles.toggleRow}>
            {state.isOnline && (
              <Pressable
                onPress={() => {
                  void actions.toggleBreak().then(result => {
                    if (!result.ok) {
                      Alert.alert('Break', result.error || "Couldn't update your break. Try again.");
                    }
                  });
                }}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={
                  state.isOnBreak ? 'Resume taking orders' : 'Pause taking orders'
                }
                style={[
                  styles.breakBtn,
                  state.isOnBreak && styles.breakBtnActive,
                ]}>
                {state.isOnBreak ? (
                  <PlayIcon size={14} color={colors.breakActiveInk} />
                ) : (
                  <PauseIcon size={14} color={colors.textSecondary} />
                )}
              </Pressable>
            )}
            <ToggleSwitch
              size="lg"
              value={state.isOnline}
              onToggle={toggleOnline}
            />
          </View>
          <AppText
            style={[
              styles.onlineLabel,
              {color: state.isOnline ? colors.primary : colors.textFaint},
            ]}>
            {state.isOnBreak
              ? t('home.onBreak')
              : state.isOnline
                ? t('home.online')
                : t('home.offline')}
          </AppText>
        </View>
      </View>

      <HubChangeBanner onHubId={onHubChanged} />

      {/* docs required banner — shown when admin requests information */}
      {state.accountStatus === 'docs_required' && (
        <Pressable
          onPress={() => nav.navigate('Docs')}
          style={styles.docsRequiredBanner}>
          <View style={styles.docsRequiredLeft}>
            <WarningIcon size={22} color="#991B1B" />
            <View>
              <AppText style={styles.docsRequiredTitle}>Documents Required</AppText>
              <AppText style={styles.docsRequiredSub}>
                Admin has requested additional documents. Tap to upload.
              </AppText>
            </View>
          </View>
          <AppText style={styles.docsRequiredChev}>›</AppText>
        </Pressable>
      )}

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

      {/* Background execution warning — a restricted app gets no orders with the
          screen off, so this stays visible until the rider fixes it. */}
      {state.isOnline && batteryRestricted && (
        <Pressable onPress={() => { void openBatteryOptimizationSettings(); }}>
          <Banner
            tone="warning"
            icon={<WarningIcon size={14} color={colors.warnText} />}
            text="Battery optimisation is on — you will miss orders when your screen is off. Tap to fix."
          />
        </Pressable>
      )}

      {/* break mode banner */}
      {state.isOnBreak && (
        <Banner
          tone="warning"
          icon={<PauseIcon size={14} color={colors.warnText} />}
          text="You're on a break — orders are paused. Tap the play button to resume."
        />
      )}

      {/* online CTA — shown first so riders see it without scrolling */}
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

      {state.isOnline && state.accountStatus === 'pending' && (
        <View style={styles.pendingBanner}>
          <AppText style={styles.pendingBannerTitle}>Application under review</AppText>
          <AppText style={styles.pendingBannerSub}>
            You're online but order dispatch is paused until your profile is approved by the hub.
          </AppText>
        </View>
      )}

      {state.isOnline && !isBulk && availableCount > 0 && state.accountStatus !== 'pending' && (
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

      <View style={wide ? styles.dashRow : styles.dashStack}>
      {/* performance */}
      <View style={[styles.section, wide && styles.dashMain]}>
        <View style={styles.sectionHead}>
          <AppText style={styles.sectionTitle}>Today's Performance</AppText>
          <Pressable onPress={() => nav.navigate('Main', {screen: 'Earnings'})}>
            <AppText style={styles.link}>View Details ›</AppText>
          </Pressable>
        </View>
        {!!homeError && state.accountStatus !== 'pending' && (
          <Pressable onPress={() => { void loadHome(); }}>
            <AppText style={styles.link}>{homeError} · Retry</AppText>
          </Pressable>
        )}
        {state.accountStatus === 'pending' && (
          <AppText style={styles.pendingNote}>
            Your application is under review — deliveries will be enabled once approved.
          </AppText>
        )}
        {homeLoading && !dashboard ? (
          <AppText style={styles.link}>Loading today's stats…</AppText>
        ) : null}
        <View style={styles.grid}>
          <StatCard
            style={[styles.gridItem, {width: statWidth, maxWidth: statWidth}]}
            iconBg={colors.primaryTint}
            icon={<AppText style={styles.rupeeIcon}>₹</AppText>}
            value={dashboard?.earnings != null ? `₹${dashboard.earnings}` : '₹0'}
            label="Earnings"
          />
          <StatCard
            style={[styles.gridItem, {width: statWidth, maxWidth: statWidth}]}
            iconBg={colors.primaryTint}
            icon={<AppText style={styles.rupeeIcon}>₹</AppText>}
            value={fmtCod(dashboard?.codCollected)}
            label="COD Collected"
          />
          <StatCard
            style={[styles.gridItem, {width: statWidth, maxWidth: statWidth}]}
            iconBg={colors.infoBg}
            icon={<BoxSmallIcon />}
            value={fmtStat(dashboard?.ordersDelivered, '0')}
            label="Orders Delivered"
          />
          <StatCard
            style={[styles.gridItem, {width: statWidth, maxWidth: statWidth}]}
            iconBg={colors.purpleChipBg}
            icon={<ClockSmallIcon />}
            value={fmtStat(dashboard?.onlineHours, '0')}
            label="Online Hours"
          />
          {dashboard?.distanceKmToday != null && (
            <StatCard
              style={[styles.gridItem, {width: statWidth, maxWidth: statWidth}]}
              iconBg={colors.infoBg}
              icon={<AppText style={styles.kmIcon}>km</AppText>}
              value={`${dashboard.distanceKmToday.toFixed(1)}`}
              label="Distance Today"
            />
          )}
          {dashboard?.earningsPerHour != null && (
            <StatCard
              style={[styles.gridItem, {width: statWidth, maxWidth: statWidth}]}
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
        style={[styles.incentive, wide && styles.dashSide]}>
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
      </View>

      {/* ── Documents Required Modal ── */}
      <Modal
        visible={docsModalVisible}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={dismissDocsModal}>
        <Pressable style={styles.modalOverlay} onPress={dismissDocsModal}>
          <Animated.View
            style={[styles.modalSheet, {transform: [{translateY: slideAnim}]}]}>
            <Pressable>
              {/* header */}
              <View style={styles.modalHandle} />
              <View style={styles.modalHeader}>
                <View style={styles.modalIconWrap}>
                  <WarningIcon size={22} color="#991B1B" />
                </View>
                <View style={styles.modalHeaderText}>
                  <AppText style={styles.modalTitle}>Documents Required</AppText>
                  <AppText style={styles.modalSub}>
                    Admin has requested the following documents
                  </AppText>
                </View>
              </View>

              {/* admin message */}
              {!!state.docsRequiredMessage && (
                <View style={styles.adminMsg}>
                  <AppText style={styles.adminMsgText}>
                    "{state.docsRequiredMessage}"
                  </AppText>
                </View>
              )}

              {/* items list */}
              <View style={styles.modalItems}>
                {(state.docsRequiredItems ?? []).map(key => (
                  <View key={key} style={styles.modalItem}>
                    <View style={styles.modalItemDot} />
                    <AppText style={styles.modalItemText}>
                      {ITEM_LABEL[key] ?? key}
                    </AppText>
                  </View>
                ))}
              </View>

              {/* actions */}
              <Pressable style={styles.reuploadBtn} onPress={goReupload}>
                <AppText style={styles.reuploadBtnText}>Re-upload Now</AppText>
              </Pressable>
              <Pressable style={styles.dismissBtn} onPress={dismissDocsModal}>
                <AppText style={styles.dismissBtnText}>I'll do this later</AppText>
              </Pressable>
            </Pressable>
          </Animated.View>
        </Pressable>
      </Modal>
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
  bulkChipText: {fontWeight: '700', fontSize: 11, color: colors.bulk},
  toggleCol: {alignItems: 'flex-end', gap: 5},
  toggleRow: {flexDirection: 'row', alignItems: 'center', gap: 8},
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

  section: {gap: 12},
  dashStack: {gap: 20},
  dashRow: {flexDirection: 'row', alignItems: 'flex-start', gap: 16},
  dashMain: {flex: 1.35, minWidth: 0},
  dashSide: {flex: 0.85, alignSelf: 'stretch'},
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

  docsRequiredBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: radius.md,
    padding: 14,
    ...shadow('sm'),
  },
  docsRequiredLeft: {flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1},
  docsRequiredTitle: {fontWeight: '700', fontSize: 13, color: '#991B1B'},
  docsRequiredSub: {fontWeight: '400', fontSize: 12, color: '#B91C1C', lineHeight: 17, marginTop: 2},
  docsRequiredChev: {fontWeight: '700', fontSize: 20, color: '#EF4444'},

  pendingNote: {
    fontWeight: '500',
    fontSize: 12,
    color: colors.textMuted,
    fontStyle: 'italic',
  },
  pendingBanner: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: radius.md,
    padding: 14,
    gap: 4,
  },
  pendingBannerTitle: {fontWeight: '700', fontSize: 13, color: '#92400E'},
  pendingBannerSub: {fontWeight: '400', fontSize: 12, color: '#78350F', lineHeight: 17},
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

  // docs required modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 36,
  },
  modalHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginBottom: 16,
  },
  modalHeader: {flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12},
  modalIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalHeaderText: {flex: 1},
  modalTitle: {fontWeight: '800', fontSize: 16, color: '#991B1B'},
  modalSub: {fontWeight: '400', fontSize: 12, color: '#B91C1C', marginTop: 2},
  adminMsg: {
    backgroundColor: '#FEF3C7',
    borderRadius: radius.md,
    padding: 11,
    marginBottom: 12,
  },
  adminMsgText: {fontWeight: '500', fontSize: 13, color: '#78350F', lineHeight: 18},
  modalItems: {gap: 8, marginBottom: 20},
  modalItem: {flexDirection: 'row', alignItems: 'center', gap: 10},
  modalItemDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#EF4444',
  },
  modalItemText: {fontWeight: '600', fontSize: 13, color: colors.ink},
  reuploadBtn: {
    backgroundColor: '#EF4444',
    borderRadius: radius.lg,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  reuploadBtnText: {fontWeight: '700', fontSize: 15, color: colors.white},
  dismissBtn: {alignItems: 'center', paddingVertical: 10},
  dismissBtnText: {fontWeight: '600', fontSize: 14, color: colors.textMuted},
});
