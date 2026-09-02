import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {Screen} from '../../components/common/Screen';
import {AppText} from '../../components/common/AppText';
import {FilterTabs} from '../../components/buttons/FilterTabs';
import {HistoryCard} from '../../components/cards/HistoryCard';
import {Card} from '../../components/cards/Card';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {HISTORY, BULK_HISTORY} from '../../mock';
import {colors} from '../../theme';

const TABS = [
  {id: 'all', label: 'All'},
  {id: 'standard', label: 'Standard'},
  {id: 'bulk', label: 'Bulk'},
];

export function HistoryScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const showBulk = state.historyFilter !== 'standard';
  const showStandard = state.historyFilter !== 'bulk';

  return (
    <Screen contentContainerStyle={styles.body}>
      <AppText style={styles.title}>History</AppText>
      <AppText style={styles.sub}>Your completed deliveries</AppText>

      <View style={styles.tabs}>
        <FilterTabs
          tabs={TABS}
          value={state.historyFilter}
          onChange={id => actions.setHistoryFilter(id as never)}
        />
      </View>

      <View style={styles.list}>
        {showBulk && (
          <Pressable onPress={() => nav.navigate('BulkHistoryDetail')}>
            <Card borderColor={colors.bulkBorder}>
              <View style={styles.bulkTop}>
                <View style={styles.bulkPill}>
                  <AppText style={styles.bulkPillText}>🛺 Bulk Batch</AppText>
                </View>
                <AppText style={styles.time}>{BULK_HISTORY.when}</AppText>
              </View>
              <AppText style={styles.bulkTitle}>
                Batch #{BULK_HISTORY.id} · {BULK_HISTORY.route}
              </AppText>
              <View style={styles.bulkBottom}>
                <AppText style={styles.meta}>
                  {BULK_HISTORY.summaryLine}
                </AppText>
                <AppText style={styles.payout}>{BULK_HISTORY.earning}</AppText>
              </View>
            </Card>
          </Pressable>
        )}

        {showStandard &&
          HISTORY.map(h => <HistoryCard key={h.num} entry={h} />)}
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
  tabs: {marginTop: 16},
  list: {gap: 12, marginTop: 16},
  bulkTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bulkPill: {
    backgroundColor: colors.bulkTint,
    borderRadius: 999,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  bulkPillText: {fontWeight: '700', fontSize: 11, color: colors.bulk},
  time: {fontWeight: '500', fontSize: 11, color: colors.textFaint},
  bulkTitle: {
    fontWeight: '700',
    fontSize: 14,
    color: colors.ink,
    marginTop: 11,
  },
  bulkBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 6,
  },
  meta: {fontWeight: '400', fontSize: 12, color: colors.textMuted, flex: 1},
  payout: {fontWeight: '800', fontSize: 15, color: colors.ink},
});
