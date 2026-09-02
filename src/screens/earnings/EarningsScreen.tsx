import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Screen} from '../../components/common/Screen';
import {AppText} from '../../components/common/AppText';
import {GradientHeroCard} from '../../components/cards/GradientHeroCard';
import {Card} from '../../components/cards/Card';
import {WEEK_EARNINGS, DAILY_BREAKDOWN} from '../../mock';
import {colors} from '../../theme';

export function EarningsScreen() {
  const w = WEEK_EARNINGS;
  return (
    <Screen contentContainerStyle={styles.body}>
      <AppText style={styles.title}>Earnings</AppText>

      <GradientHeroCard style={styles.hero}>
        <AppText style={styles.heroKicker}>THIS WEEK</AppText>
        <AppText style={styles.heroValue}>{w.weekTotal}</AppText>
        <View style={styles.heroStats}>
          <HeroStat value={String(w.deliveries)} label="Deliveries" />
          <HeroStat value={w.avgPerOrder} label="Avg / order" />
          <HeroStat value={w.onlineHours} label="Online" />
        </View>
      </GradientHeroCard>

      <Card style={styles.payoutCard}>
        <View>
          <AppText style={styles.payoutTitle}>Next payout</AppText>
          <AppText style={styles.payoutSub}>{w.nextPayoutSchedule}</AppText>
        </View>
        <View style={styles.payoutRight}>
          <AppText style={styles.payoutValue}>{w.nextPayout}</AppText>
          <AppText style={styles.payoutWhen}>{w.nextPayoutWhen}</AppText>
        </View>
      </Card>

      <AppText style={styles.section}>Earnings breakdown</AppText>
      <Card padded={false}>
        {w.breakdown.map((b, i) => (
          <View
            key={b.label}
            style={[
              styles.row,
              i < w.breakdown.length - 1 && styles.rowBorder,
            ]}>
            <AppText
              style={[styles.rowLabel, b.purple && {color: colors.bulk}]}>
              {b.label}
            </AppText>
            <AppText style={styles.rowValue}>{b.value}</AppText>
          </View>
        ))}
      </Card>

      <AppText style={styles.section}>Daily breakdown</AppText>
      <Card padded={false}>
        {DAILY_BREAKDOWN.map((d, i) => (
          <View
            key={d.day}
            style={[
              styles.dayRow,
              i < DAILY_BREAKDOWN.length - 1 && styles.rowBorder,
            ]}>
            <View style={styles.dayLeft}>
              <View style={styles.dayChip}>
                <AppText style={styles.dayChipText}>{d.day}</AppText>
              </View>
              <View>
                <AppText style={styles.dayDate}>{d.date}</AppText>
                <AppText style={styles.dayMeta}>
                  {d.orders} orders · {d.hours}
                </AppText>
              </View>
            </View>
            <AppText style={styles.dayAmount}>₹{d.amount}</AppText>
          </View>
        ))}
      </Card>
    </Screen>
  );
}

function HeroStat({value, label}: {value: string; label: string}) {
  return (
    <View>
      <AppText style={styles.heroStatValue}>{value}</AppText>
      <AppText style={styles.heroStatLabel}>{label}</AppText>
    </View>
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
  hero: {marginTop: 16},
  heroKicker: {
    fontWeight: '500',
    fontSize: 12,
    color: colors.onPrimarySoft,
    letterSpacing: 0.4,
  },
  heroValue: {
    fontWeight: '800',
    fontSize: 34,
    color: colors.white,
    marginTop: 4,
    letterSpacing: -1,
  },
  heroStats: {flexDirection: 'row', gap: 20, marginTop: 16},
  heroStatValue: {fontWeight: '700', fontSize: 16, color: colors.white},
  heroStatLabel: {fontWeight: '400', fontSize: 11, color: colors.onPrimarySoft},
  payoutCard: {
    marginTop: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  payoutTitle: {fontWeight: '700', fontSize: 14, color: colors.ink},
  payoutSub: {fontWeight: '400', fontSize: 12, color: colors.textMuted},
  payoutRight: {alignItems: 'flex-end'},
  payoutValue: {fontWeight: '800', fontSize: 18, color: colors.primary},
  payoutWhen: {fontWeight: '400', fontSize: 11, color: colors.textMuted},
  section: {
    fontWeight: '700',
    fontSize: 15,
    color: colors.ink,
    marginTop: 22,
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  rowBorder: {borderBottomWidth: 1, borderBottomColor: colors.divider},
  rowLabel: {fontWeight: '600', fontSize: 13, color: colors.ink},
  rowValue: {fontWeight: '800', fontSize: 15, color: colors.ink},
  dayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  dayLeft: {flexDirection: 'row', alignItems: 'center', gap: 12},
  dayChip: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colors.primaryTint08,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayChipText: {fontWeight: '700', fontSize: 12, color: colors.primary},
  dayDate: {fontWeight: '700', fontSize: 13, color: colors.ink},
  dayMeta: {fontWeight: '400', fontSize: 11, color: colors.textMuted},
  dayAmount: {fontWeight: '800', fontSize: 15, color: colors.ink},
});
