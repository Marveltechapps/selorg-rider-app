import React from 'react';
import {Pressable, ScrollView, StyleSheet, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {AppText} from '../../components/common/AppText';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {phoneMasked} from '../../store/selectors';
import {HUBS, VEHICLES} from '../../mock';
import {colors, radius} from '../../theme';

export function ObReviewScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();

  const rows = [
    ['Name', state.obName || '—'],
    ['Email', state.obEmail || '—'],
    ['Phone', `+91 ${phoneMasked(state)}`],
    [
      'Vehicle',
      `${(VEHICLES.find(v => v.id === state.obVehicle) || {}).label || '—'} · ${
        state.obVehicleNo || '—'
      }`,
    ],
    ['Hub', (HUBS.find(h => h.id === state.obHub) || {}).name || '—'],
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.body}
        showsVerticalScrollIndicator={false}>
        <Pressable
          onPress={() => nav.goBack()}
          hitSlop={10}
          style={styles.backBtn}>
          <AppText style={styles.back}>‹</AppText>
        </Pressable>
        <AppText style={styles.title}>Review your details</AppText>
        <AppText style={styles.sub}>Confirm everything looks right</AppText>

        <View style={styles.card}>
          {rows.map(([label, value]) => (
            <View key={label} style={[styles.row, styles.rowBorder]}>
              <AppText style={styles.rowLabel}>{label}</AppText>
              <AppText style={styles.rowValue}>{value}</AppText>
            </View>
          ))}
          <View style={styles.row}>
            <AppText style={styles.rowLabel}>Documents</AppText>
            <AppText style={[styles.rowValue, {color: colors.primary}]}>
              ✓ All uploaded
            </AppText>
          </View>
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <PrimaryButton
          label="Submit Application"
          onPress={() => {
            actions.submitOnboard();
            nav.navigate('Pending');
          }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: colors.white},
  body: {paddingHorizontal: 24, paddingTop: 4, paddingBottom: 16, flexGrow: 1},
  backBtn: {alignSelf: 'flex-start', paddingVertical: 4},
  back: {fontWeight: '700', fontSize: 22, color: colors.textSecondary},
  title: {
    fontWeight: '800',
    fontSize: 22,
    color: colors.inkStrong,
    letterSpacing: -0.4,
    marginTop: 14,
  },
  sub: {fontWeight: '400', fontSize: 13, color: colors.textMuted, marginTop: 4},
  card: {
    backgroundColor: colors.fieldBg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    paddingHorizontal: 16,
    marginTop: 20,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 13,
  },
  rowBorder: {borderBottomWidth: 1, borderBottomColor: colors.hairline},
  rowLabel: {fontWeight: '400', fontSize: 13, color: colors.textMuted},
  rowValue: {
    fontWeight: '700',
    fontSize: 13,
    color: colors.ink,
    flexShrink: 1,
    textAlign: 'right',
  },
  footer: {paddingHorizontal: 24, paddingBottom: 8, paddingTop: 8},
});
