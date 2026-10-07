import React from 'react';
import {StyleSheet, View} from 'react-native';
import {AppText} from '../../components/common/AppText';
import {GiftIcon} from '../../components/common/Icons';
import {SuccessScreen} from '../../components/feedback/SuccessScreen';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {activeOrder} from '../../store/selectors';
import {useRoute, type RouteProp} from '@react-navigation/native';
import type {RootStackParamList} from '../../types/navigation';
import {colors} from '../../theme';

export function CompleteScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const a = activeOrder(state);
  const summary = useRoute<RouteProp<RootStackParamList, 'Complete'>>().params;

  if (!a) {
    return (
      <SuccessScreen
        gradient={[colors.primary, colors.primaryDark]}
        title="Delivered!"
        subtitle="Order completed"
        body={null}
        footer={
          <PrimaryButton
            label="Back to Orders"
            variant="white"
            onPress={() => {
              actions.finishFlow();
              nav.navigate('Main', {screen: 'Orders'});
            }}
          />
        }
      />
    );
  }

  return (
    <SuccessScreen
      gradient={[colors.primary, colors.primaryDark]}
      title="Delivered!"
      subtitle={`${a.num} handed over successfully`}
      body={
        <View style={styles.card}>
          <AppText style={styles.earnLabel}>You earned</AppText>
          <AppText style={styles.earnValue}>₹{summary?.payout ?? a.payout}</AppText>
          {a.tip != null && a.tip > 0 && (
            <View style={styles.tipRow}>
              <GiftIcon size={16} color={colors.primary} />
              <AppText style={styles.tipText}>
                Includes ₹{a.tip} tip from customer
              </AppText>
            </View>
          )}
          <View style={styles.stats}>
            <Stat
              value={summary?.tripMinutes != null ? `${summary.tripMinutes} min` : a.time || '—'}
              label="Trip time"
            />
            <Stat
              value={summary?.distanceKm != null ? `${summary.distanceKm} km` : a.distance || '—'}
              label="Distance"
            />
          </View>
        </View>
      }
      footer={
        <PrimaryButton
          label="Back to Orders"
          variant="white"
          onPress={() => {
            actions.finishFlow();
            nav.navigate('Main', {screen: 'Orders'});
          }}
        />
      }
    />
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
  card: {
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 16,
    padding: 20,
    marginTop: 26,
    width: '100%',
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 10,
    alignSelf: 'flex-start',
  },
  tipText: {fontWeight: '600', fontSize: 12, color: colors.white},
  earnLabel: {fontWeight: '400', fontSize: 12, color: colors.onPrimarySoft},
  earnValue: {
    fontWeight: '800',
    fontSize: 40,
    color: colors.white,
    marginTop: 2,
    letterSpacing: -1,
  },
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.18)',
  },
  statValue: {
    fontWeight: '700',
    fontSize: 15,
    color: colors.white,
    textAlign: 'center',
  },
  statLabel: {
    fontWeight: '400',
    fontSize: 11,
    color: colors.onPrimarySoft,
    textAlign: 'center',
  },
});
