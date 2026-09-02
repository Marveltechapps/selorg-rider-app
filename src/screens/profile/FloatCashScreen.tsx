import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Screen} from '../../components/common/Screen';
import {AppText} from '../../components/common/AppText';
import {ScreenHeader} from '../../components/headers/ScreenHeader';
import {GradientHeroCard} from '../../components/cards/GradientHeroCard';
import {OutlineButton} from '../../components/buttons/OutlineButton';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {floatTxns} from '../../store/selectors';
import {colors, radius} from '../../theme';

export function FloatCashScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const txns = floatTxns(state);

  return (
    <Screen background={colors.white} contentContainerStyle={styles.body}>
      <ScreenHeader title="Floating Cash" onBack={() => nav.goBack()} />

      <GradientHeroCard style={styles.hero}>
        <AppText style={styles.kicker}>CASH IN HAND (COD)</AppText>
        <AppText style={styles.value}>
          ₹{state.floatingCash.toLocaleString('en-IN')}
        </AppText>
        <AppText style={styles.limit}>
          Deposit limit: ₹2,000 · Deposit before end of shift
        </AppText>
      </GradientHeroCard>

      <OutlineButton
        label="Deposit cash to Selorg"
        onPress={actions.openDeposit}
        height={50}
        borderRadius={radius.md}
        style={styles.depositBtn}
      />

      <AppText style={styles.section}>Recent transactions</AppText>
      <View>
        {txns.map((t, i) => (
          <View key={`${t.label}-${i}`} style={styles.row}>
            <View style={styles.rowLeft}>
              <AppText style={styles.rowLabel}>{t.label}</AppText>
              <AppText style={styles.rowTime}>{t.time}</AppText>
            </View>
            <AppText
              style={[
                styles.rowAmt,
                {color: t.pos ? colors.primary : colors.danger},
              ]}>
              {t.amt}
            </AppText>
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24},
  hero: {marginTop: 16},
  kicker: {
    fontWeight: '500',
    fontSize: 12,
    color: colors.onPrimarySoft,
    letterSpacing: 0.4,
  },
  value: {
    fontWeight: '800',
    fontSize: 34,
    color: colors.white,
    marginTop: 4,
    letterSpacing: -1,
  },
  limit: {
    fontWeight: '400',
    fontSize: 12,
    color: colors.onPrimarySoft,
    marginTop: 6,
  },
  depositBtn: {marginTop: 14},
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
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  rowLeft: {flex: 1},
  rowLabel: {fontWeight: '600', fontSize: 13, color: colors.ink},
  rowTime: {fontWeight: '400', fontSize: 11, color: colors.textFaint},
  rowAmt: {fontWeight: '800', fontSize: 14},
});
