import React from 'react';
import {Alert, Pressable, ScrollView, StatusBar, StyleSheet, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {AppText} from '../../components/common/AppText';
import {MapPinIcon, ClockSmallIcon, HourglassIcon, PhoneIcon} from '../../components/common/Icons';
import {GradientView} from '../../components/common/GradientView';
import {LiveMap} from '../../components/feedback/LiveMap';
import {StopRail} from '../../components/feedback/StopRail';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {OutlineButton} from '../../components/buttons/OutlineButton';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {useHubDataVersion} from '../../hooks/useHubDataVersion';
import {selectBulk} from '../../store/selectors';
import {bulkApi} from '../../services/api/bulkApi';
import {getCurrentPosition} from '../../services/location/locationTracker';
import {hubLatLng, stopLatLng} from '../../utils/mapCoords';
import {useMaskedCall} from '../../hooks/useMaskedCall';
import {colors} from '../../theme';

export function BulkActiveScreen() {
  const nav = useAppNavigation();
  const insets = useSafeAreaInsets();
  const {state, actions} = useRider();
  const b = selectBulk(state);
  const cur = b.current;
  const {callState, requestCall} = useMaskedCall();
  // Re-render when the live hub list changes so the hub pin follows admin edits.
  useHubDataVersion();

  const phaseAction = async () => {
    if (state.bulkStopPhase === 'arrived') {
      nav.navigate('BulkVerify');
      return;
    }
    const stopId = cur?.id;
    if (!stopId) {
      return;
    }
    const phase =
      state.bulkStopPhase === 'toNav' ? 'navigating' : 'arrived';
    let location: {latitude: number; longitude: number} | undefined;
    if (phase === 'arrived') {
      const point = await getCurrentPosition().catch(() => null);
      if (!point) {
        Alert.alert('Location needed', 'Turn on location before marking arrived.');
        return;
      }
      location = {latitude: point.latitude, longitude: point.longitude};
    }
    const result = await bulkApi.arrive(stopId, phase, location);
    if (result.ok) {
      actions.bulkPhaseAdvance();
    } else {
      Alert.alert('Could not update this stop', result.error || 'Try again.');
    }
  };

  return (
    <View style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor={colors.bulkDark} />
      <ScrollView showsVerticalScrollIndicator={false}>
        <GradientView
          colors={[colors.bulkDark, colors.bulk]}
          angle={150}
          style={[styles.header, {paddingTop: insets.top + 16}]}>
          <View style={styles.headerTop}>
            <AppText style={styles.headerKicker}>
              BULK DELIVERY · #{b.batchId}
            </AppText>
            <Pressable
              onPress={() => {
                actions.setBulkReturn('BulkActive');
                nav.navigate('BulkAllStops');
              }}>
              <AppText style={styles.allStops}>All Stops ›</AppText>
            </Pressable>
          </View>
          <View style={styles.stats}>
            <Stat value={`${b.completed}/${b.total}`} label="Delivered" />
            <Stat value={String(b.remaining)} label="Remaining" />
            <Stat value={String(b.failed)} label="Failed" />
          </View>
          <View style={styles.rail}>
            <StopRail stops={b.stops} currentIdx={b.currentIdx} />
          </View>
        </GradientView>

        <LiveMap
          height={230}
          direction={stopLatLng(cur) ? 'toCustomer' : 'toStore'}
          accent={colors.bulk}
          destination={stopLatLng(cur) ?? hubLatLng(state.epHubId || state.obHub)}
        />

        {b.notDone && cur && (
          <View style={styles.body}>
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <View style={styles.stopPill}>
                  <AppText style={styles.stopPillText}>
                    STOP {cur.idx + 1} OF {b.total}
                  </AppText>
                </View>
                <Pressable
                  onPress={() => {
                    actions.openStopDetail(b.currentIdx, 'BulkActive');
                    nav.navigate('BulkStopDetail');
                  }}>
                  <AppText style={styles.detailsLink}>Order Details ›</AppText>
                </Pressable>
              </View>
              <AppText style={styles.customer}>{cur.customer}</AppText>
              <AppText style={styles.addr}>
                {cur.num} · {cur.addr}
              </AppText>
              <View style={styles.pills}>
                <View style={[styles.pill, styles.pillRow]}>
                  <MapPinIcon size={11} color={colors.textSecondary} />
                  <AppText style={styles.pillText}>{cur.dist}</AppText>
                </View>
                <View style={[styles.pill, styles.pillRow]}>
                  <ClockSmallIcon size={11} color={colors.textSecondary} />
                  <AppText style={styles.pillText}>{cur.eta}</AppText>
                </View>
                <Pressable
                  onPress={() => { void requestCall(cur.orderId || cur.id || ''); }}
                  disabled={callState === 'connecting'}
                  style={[styles.pill, styles.pillRow]}>
                  {callState === 'connecting'
                    ? <HourglassIcon size={11} color={colors.textFaint} />
                    : <PhoneIcon size={11} color={colors.primary} />}
                  <AppText style={[styles.pillText, {color: callState === 'connecting' ? colors.textFaint : colors.primary}]}>
                    {callState === 'connecting' ? 'Calling…' : 'Call'}
                  </AppText>
                </Pressable>
              </View>
              {state.bulkStopPhase === 'navigating' && (
                <AppText style={styles.navNote}>
                  Navigating · tap Mark Arrived once you reach the drop point
                </AppText>
              )}
              <PrimaryButton
                label={b.phaseBtnLabel}
                variant="purple"
                onPress={phaseAction}
                height={52}
                style={styles.phaseBtn}
              />
              <OutlineButton
                label="Report Delivery Issue"
                tone="danger"
                height={44}
                borderRadius={999}
                onPress={() => actions.openException(b.currentIdx)}
                style={styles.reportBtn}
              />
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function Stat({value, label}: {value: string; label: string}) {
  return (
    <View>
      <AppText style={styles.statValue}>{value}</AppText>
      <AppText style={styles.statLabel}>{label}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: colors.screen},
  // paddingTop applied inline (safe-area inset + 16) so the gradient runs
  // behind the status bar rather than leaving a plain band above it.
  header: {paddingHorizontal: 16, paddingBottom: 16},
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerKicker: {fontWeight: '700', fontSize: 12, color: colors.bulkOnDark},
  allStops: {fontWeight: '700', fontSize: 12, color: colors.white},
  stats: {flexDirection: 'row', gap: 16, marginTop: 9},
  statValue: {fontWeight: '800', fontSize: 17, color: colors.white},
  statLabel: {fontWeight: '400', fontSize: 10, color: colors.bulkOnDark},
  rail: {marginTop: 12},
  body: {padding: 16},
  card: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 16,
    shadowColor: '#101828',
    shadowOpacity: 0.08,
    shadowRadius: 20,
    shadowOffset: {width: 0, height: 6},
    elevation: 4,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stopPill: {
    backgroundColor: colors.bulkTint,
    borderRadius: 999,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  stopPillText: {fontWeight: '700', fontSize: 11, color: colors.bulk},
  detailsLink: {fontWeight: '600', fontSize: 12, color: colors.primary},
  customer: {fontWeight: '800', fontSize: 17, color: colors.ink, marginTop: 12},
  addr: {
    fontWeight: '400',
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  pills: {flexDirection: 'row', gap: 8, marginTop: 12},
  pill: {
    flex: 1,
    backgroundColor: colors.fieldBg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 9,
    paddingVertical: 8,
    alignItems: 'center',
  },
  pillRow: {flexDirection: 'row', alignItems: 'center', gap: 4},
  pillText: {fontWeight: '600', fontSize: 12, color: colors.textSecondary},
  navNote: {fontWeight: '600', fontSize: 12, color: colors.bulk, marginTop: 10},
  phaseBtn: {marginTop: 14},
  reportBtn: {marginTop: 10},
});
