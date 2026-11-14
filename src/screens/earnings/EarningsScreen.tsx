import React, {useCallback, useEffect, useRef, useState} from 'react';
import {ActivityIndicator, Pressable, StyleSheet, TextInput, View} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {Screen} from '../../components/common/Screen';
import {AppText} from '../../components/common/AppText';
import {GradientHeroCard} from '../../components/cards/GradientHeroCard';
import {Card} from '../../components/cards/Card';
import {riderApi, newIdempotencyKey, type EarningsSummary} from '../../services/api';
import type {EarningsDashboard} from '../../services/api/riderApi';
import {riderSocketService} from '../../services/realtime/riderSocketService';
import type {EarningsDay} from '../../types';
import {colors} from '../../theme';

type Period = 'today' | 'week' | 'month';
const PERIODS: {id: Period; label: string}[] = [
  {id: 'today', label: 'Today'},
  {id: 'week', label: 'This week'},
  {id: 'month', label: 'This month'},
];

export function EarningsScreen() {
  const [period, setPeriod] = useState<Period>('week');
  const [summary, setSummary] = useState<EarningsSummary | null>(null);
  const [dashboard, setDashboard] = useState<EarningsDashboard | null>(null);
  const [daily, setDaily] = useState<EarningsDay[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawNote, setWithdrawNote] = useState('');
  const [withdrawing, setWithdrawing] = useState(false);
  const withdrawKey = useRef(newIdempotencyKey());

  const load = useCallback(async (p: Period = 'week') => {
    setLoading(true);
    setError('');
    try {
      const [summaryResult, dailyResult, dashboardResult] = await Promise.allSettled([
        riderApi.getEarningsSummary(p),
        riderApi.getDailyBreakdown(p),
        riderApi.getEarningsDashboard(),
      ]);
      if (summaryResult.status === 'rejected') {
        const message = summaryResult.reason instanceof Error
          ? summaryResult.reason.message
          : 'Could not load earnings.';
        setError(message);
        setSummary(null);
        setDaily([]);
        return;
      }
      setSummary(summaryResult.value);
      setDaily(dailyResult.status === 'fulfilled' ? dailyResult.value : []);
      setDashboard(dashboardResult.status === 'fulfilled' ? dashboardResult.value : null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load earnings.');
      setSummary(null);
      setDaily([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const handlePeriod = (p: Period) => {
    setPeriod(p);
    void load(p);
  };

  useFocusEffect(
    useCallback(() => {
      void load(period);
    }, [load, period]),
  );

  useEffect(() => {
    return riderSocketService.on('earnings:updated', () => {
      void load(period);
    });
  }, [load, period]);

  const submitWithdrawal = async () => {
    const amount = Number(withdrawAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setWithdrawNote('Enter the amount you want to withdraw.');
      return;
    }
    setWithdrawing(true);
    setWithdrawNote('');
    const result = await riderApi.withdraw(amount, withdrawKey.current);
    setWithdrawing(false);
    if (!result.ok) {
      setWithdrawNote(result.error || 'Withdrawal could not be requested.');
      return;
    }
    withdrawKey.current = newIdempotencyKey();
    setWithdrawAmount('');
    setWithdrawNote(`Request ${result.data?.status || 'PENDING'} for ₹${result.data?.amount ?? amount}. It stays pending until finance records the bank transfer.`);
    void load(period);
  };

  if (loading && !summary && !error) {
    return (
      <Screen contentContainerStyle={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </Screen>
    );
  }

  if (error && !summary) {
    return (
      <Screen contentContainerStyle={styles.center}>
        <AppText style={styles.errorText}>{error}</AppText>
        <Pressable onPress={() => { void load(period); }} style={styles.retryBtn}>
          <AppText style={styles.retryLabel}>Retry</AppText>
        </Pressable>
      </Screen>
    );
  }

  const w = summary!;
  const empty = w.orders === 0 && daily.length === 0;
  const periodText = (
    PERIODS.find(p => p.id === period)?.label ?? 'This week'
  ).toLowerCase();

  return (
    <Screen contentContainerStyle={styles.body}>
      <AppText style={styles.title}>Earnings</AppText>

      {dashboard ? (
        <View>
          <View style={styles.statGrid}>
            <Stat label="Today" value={inr(dashboard.todayEarnings)} />
            <Stat label="This week" value={inr(dashboard.weeklyEarnings)} />
            <Stat label="Delivery pay" value={inr(dashboard.totalDeliveryEarnings)} />
            <Stat label="Tips" value={inr(dashboard.totalTips)} />
            <Stat label="Available" value={inr(dashboard.availableBalance)} />
            <Stat label="Pending" value={inr(dashboard.pendingEarnings)} />
          </View>
          {dashboard.reservedBalance > 0 ? (
            <AppText style={styles.note}>
              {inr(dashboard.reservedBalance)} is reserved for a withdrawal or weekly payout and is not available to withdraw again.
            </AppText>
          ) : null}

          <AppText style={styles.section}>Withdraw</AppText>
          <Card>
            <TextInput
              value={withdrawAmount}
              onChangeText={setWithdrawAmount}
              keyboardType="number-pad"
              placeholder="Amount"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />
            <Pressable onPress={() => { void submitWithdrawal(); }} style={styles.withdrawBtn} disabled={withdrawing}>
              <AppText style={styles.retryLabel}>{withdrawing ? 'Requesting…' : 'Request withdrawal'}</AppText>
            </Pressable>
            {!!withdrawNote && <AppText style={styles.note}>{withdrawNote}</AppText>}
          </Card>

          <AppText style={styles.section}>Weekly payouts</AppText>
          {dashboard.payouts.length === 0 ? (
            <Card style={styles.emptyCard}>
              <AppText style={styles.emptyText}>No weekly payout yet. Available earnings stay in your balance until the weekly run or a withdrawal.</AppText>
            </Card>
          ) : (
            <Card padded={false}>
              {dashboard.payouts.map((payout, i) => (
                <View key={payout.id} style={[styles.row, i < dashboard.payouts.length - 1 && styles.rowBorder]}>
                  <View>
                    <AppText style={styles.rowLabel}>{payout.cycle || payout.weekKey}</AppText>
                    <AppText style={styles.note}>Delivery {inr(payout.weekDelivery)} · Tips {inr(payout.weekTips)} · {payout.status}</AppText>
                  </View>
                  <AppText style={styles.rowValue}>{inr(payout.payableAmount)}</AppText>
                </View>
              ))}
            </Card>
          )}

          <AppText style={styles.section}>Transactions</AppText>
          {dashboard.transactions.length === 0 ? (
            <Card style={styles.emptyCard}>
              <AppText style={styles.emptyText}>No wallet transactions yet</AppText>
            </Card>
          ) : (
            <Card padded={false}>
              {dashboard.transactions.slice(0, 12).map((txn, i) => (
                <View key={txn.id} style={[styles.row, i < Math.min(11, dashboard.transactions.length - 1) && styles.rowBorder]}>
                  <View style={styles.txnCopy}>
                    <AppText style={styles.rowLabel}>{txn.description}</AppText>
                    <AppText style={styles.note}>{txn.category} · {txn.status}</AppText>
                  </View>
                  <AppText style={styles.rowValue}>{txn.type === 'debit' ? '−' : '+'}{inr(txn.amount)}</AppText>
                </View>
              ))}
            </Card>
          )}
        </View>
      ) : null}

      <View style={styles.periodRow}>
        {PERIODS.map(p => (
          <Pressable
            key={p.id}
            onPress={() => handlePeriod(p.id)}
            style={[
              styles.periodChip,
              period === p.id && styles.periodChipActive,
            ]}>
            <AppText
              style={[
                styles.periodChipText,
                period === p.id && styles.periodChipTextActive,
              ]}>
              {p.label}
            </AppText>
          </Pressable>
        ))}
      </View>

      <GradientHeroCard style={styles.hero}>
        <AppText style={styles.heroKicker}>
          {PERIODS.find(p => p.id === period)?.label.toUpperCase() ?? 'THIS WEEK'}
        </AppText>
        <AppText style={styles.heroValue}>{w.total}</AppText>
        <View style={styles.heroStats}>
          <HeroStat value={String(w.orders)} label="Deliveries" />
          <HeroStat value={w.avgPerOrder} label="Avg / order" />
          <HeroStat value={w.hours} label="Online" />
        </View>
      </GradientHeroCard>

      {!!w.nextPayoutSchedule && (
        <Card style={styles.payoutCard}>
          <View>
            <AppText style={styles.payoutTitle}>Next payout</AppText>
            <AppText style={styles.payoutSub}>{w.nextPayoutSchedule}</AppText>
          </View>
          <View style={styles.payoutRight}>
            <AppText style={styles.payoutValue}>{w.nextPayout}</AppText>
            {!!w.nextPayoutWhen && (
              <AppText style={styles.payoutWhen}>{w.nextPayoutWhen}</AppText>
            )}
          </View>
        </Card>
      )}

      <AppText style={styles.section}>Earnings breakdown</AppText>
      {w.breakdown.length === 0 ? (
        <Card style={styles.emptyCard}>
          <AppText style={styles.emptyText}>No earnings {periodText} yet</AppText>
        </Card>
      ) : (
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
              <AppText style={styles.rowValue}>{b.amount}</AppText>
            </View>
          ))}
        </Card>
      )}

      <AppText style={styles.section}>Daily breakdown</AppText>
      {daily.length === 0 ? (
        <Card style={styles.emptyCard}>
          <AppText style={styles.emptyText}>
            {empty ? `No delivery activity ${periodText}` : 'No daily breakdown available'}
          </AppText>
        </Card>
      ) : (
        <Card padded={false}>
          {daily.map((d, i) => (
            <View
              key={`${d.day}-${d.date}`}
              style={[
                styles.dayRow,
                i < daily.length - 1 && styles.rowBorder,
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
              <AppText style={styles.dayAmount}>
                {String(d.amount).startsWith('₹') ? String(d.amount) : `₹${d.amount}`}
              </AppText>
            </View>
          ))}
        </Card>
      )}
    </Screen>
  );
}

function inr(amount: number): string {
  return `₹${Math.round(amount || 0).toLocaleString('en-IN')}`;
}

function Stat({label, value}: {label: string; value: string}) {
  return (
    <View style={styles.stat}>
      <AppText style={styles.statLabel}>{label}</AppText>
      <AppText style={styles.statValue}>{value}</AppText>
    </View>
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
  body: {padding: 16, paddingBottom: 24, gap: 0},
  periodRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
    marginBottom: 4,
  },
  periodChip: {
    flex: 1,
    height: 36,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  periodChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  periodChipText: {fontWeight: '700', fontSize: 12, color: colors.textSecondary},
  periodChipTextActive: {color: colors.white},
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 16,
  },
  errorText: {
    fontWeight: '500',
    fontSize: 14,
    color: colors.textMuted,
    textAlign: 'center',
  },
  retryBtn: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
    backgroundColor: colors.primaryTint08,
  },
  retryLabel: {fontWeight: '700', fontSize: 14, color: colors.primary},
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
  emptyCard: {padding: 20, alignItems: 'center'},
  emptyText: {fontWeight: '500', fontSize: 13, color: colors.textMuted},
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
  statGrid: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12},
  stat: {
    width: '48%',
    backgroundColor: '#F8FAF8',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  statLabel: {fontSize: 11, fontWeight: '600', color: colors.textMuted},
  statValue: {marginTop: 4, fontSize: 16, fontWeight: '800', color: colors.ink},
  note: {marginTop: 8, fontSize: 12, color: colors.textMuted},
  input: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: colors.ink,
  },
  withdrawBtn: {
    marginTop: 10,
    backgroundColor: colors.primary,
    borderRadius: 10,
    alignItems: 'center',
    paddingVertical: 12,
  },
  txnCopy: {flex: 1, paddingRight: 12},
});
