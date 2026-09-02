import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {AppText} from '../../components/common/AppText';
import {OutlineButton} from '../../components/buttons/OutlineButton';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {resetTo} from '../../navigation/navigationRef';
import {useRider} from '../../store/RiderContext';
import {appId} from '../../store/selectors';
import {HUBS} from '../../mock';
import {colors, radius} from '../../theme';

export function PendingScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const hub = (HUBS.find(h => h.id === state.obHub) || {}).name || '—';

  const goBack = () => {
    actions.logout();
    resetTo('AuthLanding');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <Pressable onPress={goBack} hitSlop={10} style={styles.backBtn}>
        <AppText style={styles.back}>‹</AppText>
      </Pressable>

      <View style={styles.body}>
        <View style={styles.iconTile}>
          <AppText style={styles.icon}>⏳</AppText>
        </View>
        <AppText style={styles.title}>Application under review</AppText>
        <AppText style={styles.copy}>
          Thanks for signing up, {state.obName || 'Arjun'}. Our team is
          verifying your documents and vehicle details. This usually takes a few
          hours.
        </AppText>
        <View style={styles.card}>
          <Row label="Application ID" value={appId(state)} />
          <Row label="Hub" value={hub} />
          <Row label="Status" value="● Pending" valueColor={colors.warn} />
        </View>
      </View>

      <View style={styles.footer}>
        <OutlineButton
          label="Check application status"
          onPress={() => {
            actions.approveAccount();
            nav.navigate('ObDone');
          }}
        />
        <AppText style={styles.demo}>
          Demo: status check simulates a review outcome
        </AppText>
      </View>
    </SafeAreaView>
  );
}

function Row({
  label,
  value,
  valueColor = colors.ink,
}: {
  label: string;
  value: string;
  valueColor?: string;
}) {
  return (
    <View style={styles.row}>
      <AppText style={styles.rowLabel}>{label}</AppText>
      <AppText style={[styles.rowValue, {color: valueColor}]}>{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: colors.white},
  backBtn: {alignSelf: 'flex-start', paddingHorizontal: 24, paddingVertical: 8},
  back: {fontWeight: '700', fontSize: 22, color: colors.textSecondary},
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  iconTile: {
    width: 88,
    height: 88,
    borderRadius: 24,
    backgroundColor: colors.warnBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {fontSize: 36},
  title: {
    fontWeight: '800',
    fontSize: 22,
    color: colors.inkStrong,
    letterSpacing: -0.4,
    marginTop: 20,
    textAlign: 'center',
  },
  copy: {
    fontWeight: '400',
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 8,
    lineHeight: 21,
    textAlign: 'center',
  },
  card: {
    alignSelf: 'stretch',
    backgroundColor: colors.fieldBg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    padding: 16,
    marginTop: 22,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  rowLabel: {fontWeight: '400', fontSize: 13, color: colors.textMuted},
  rowValue: {fontWeight: '700', fontSize: 13},
  footer: {paddingHorizontal: 24, paddingBottom: 12, gap: 10},
  demo: {
    textAlign: 'center',
    fontWeight: '400',
    fontSize: 11,
    color: colors.textFaint2,
  },
});
