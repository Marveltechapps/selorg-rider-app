import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Screen} from '../../components/common/Screen';
import {AppText} from '../../components/common/AppText';
import {ScreenHeader} from '../../components/headers/ScreenHeader';
import {StatTile} from '../../components/cards/StatTile';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {BULK_HISTORY} from '../../mock';
import {colors, radius} from '../../theme';

export function BulkHistoryDetailScreen() {
  const nav = useAppNavigation();
  const d = BULK_HISTORY.detail;
  const rows = [
    ['Vehicle', d.vehicle],
    ['Distance', d.distance],
    ['Duration', d.duration],
    ['Earnings', d.earnings],
  ];

  return (
    <Screen background={colors.white} contentContainerStyle={styles.body}>
      <ScreenHeader
        title={`Batch #${BULK_HISTORY.id}`}
        subtitle={`Yesterday · ${BULK_HISTORY.route}`}
        onBack={() => nav.goBack()}
      />

      <View style={styles.tiles}>
        <StatTile tone="flat" value={String(d.orders)} label="Orders" />
        <StatTile
          tone="flat"
          value={String(d.delivered)}
          label="Delivered"
          valueColor={colors.primary}
        />
        <StatTile
          tone="flat"
          value={String(d.failed)}
          label="Failed"
          valueColor={colors.danger}
        />
      </View>

      <View style={styles.card}>
        {rows.map(([label, value], i) => (
          <View
            key={label}
            style={[styles.row, i < rows.length - 1 && styles.rowBorder]}>
            <AppText style={styles.rowLabel}>{label}</AppText>
            <AppText
              style={[
                styles.rowValue,
                label === 'Earnings' && {color: colors.primary},
              ]}>
              {value}
            </AppText>
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {paddingHorizontal: 20, paddingTop: 8, paddingBottom: 30},
  tiles: {flexDirection: 'row', gap: 10, marginTop: 18},
  card: {
    backgroundColor: colors.fieldBg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingHorizontal: 16,
    marginTop: 16,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 11,
  },
  rowBorder: {borderBottomWidth: 1, borderBottomColor: colors.hairline},
  rowLabel: {fontWeight: '400', fontSize: 13, color: colors.textMuted},
  rowValue: {fontWeight: '700', fontSize: 13, color: colors.ink},
});
