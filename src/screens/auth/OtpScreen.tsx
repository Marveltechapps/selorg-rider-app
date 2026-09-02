import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Screen} from '../../components/common/Screen';
import {AppText} from '../../components/common/AppText';
import {OtpInput} from '../../components/inputs/OtpInput';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {TextButton} from '../../components/buttons/TextButton';
import {Banner} from '../../components/feedback/Banner';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {resetTo} from '../../navigation/navigationRef';
import {useRider} from '../../store/RiderContext';
import {otpTarget} from '../../store/selectors';
import {colors} from '../../theme';

export function OtpScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();

  const onVerify = () => {
    if (state.otp.length !== 4) {
      return;
    }
    if (state.loginMethod !== 'email' && state.phone === '9000000000') {
      actions.verifyOtp(); // sets error
      return;
    }
    actions.verifyOtp();
    if (state.authIntent === 'signup') {
      resetTo(state.accountStatus === 'approved' ? 'Main' : 'ObWelcome');
      return;
    }
    resetTo('Main');
  };

  return (
    <Screen background={colors.white} contentContainerStyle={styles.body}>
      <TextButton
        label="‹ Back"
        onPress={() => {
          actions.resetOtp();
          nav.goBack();
        }}
        color={colors.textSecondary}
        weight="600"
        size={14}
      />
      <AppText style={styles.title}>Verify OTP</AppText>
      <AppText style={styles.sub}>
        Enter the 4-digit code sent to{'\n'}
        <AppText style={styles.target}>{otpTarget(state)}</AppText>
      </AppText>

      <View style={styles.otpWrap}>
        <OtpInput value={state.otp} onChange={actions.setOtp} />
      </View>

      {!!state.otpError && (
        <Banner
          tone="danger"
          icon="⚠"
          text={state.otpError}
          style={styles.err}
        />
      )}

      <View style={styles.row}>
        <TextButton
          label="Autofill demo code"
          onPress={() => actions.setOtp('1234')}
        />
        <AppText style={styles.resend}>Resend in 0:24</AppText>
      </View>

      <PrimaryButton
        label="Verify & Continue"
        onPress={onVerify}
        disabled={state.otp.length !== 4}
        style={styles.cta}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {paddingHorizontal: 28, paddingTop: 8, paddingBottom: 32},
  title: {
    marginTop: 26,
    fontWeight: '800',
    fontSize: 22,
    color: colors.inkStrong,
    letterSpacing: -0.4,
  },
  sub: {
    fontWeight: '400',
    fontSize: 14,
    color: colors.textMuted,
    marginTop: 6,
    lineHeight: 21,
  },
  target: {color: colors.inkStrong, fontWeight: '600'},
  otpWrap: {marginTop: 24},
  err: {marginTop: 12},
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
  },
  resend: {fontWeight: '400', fontSize: 13, color: colors.textFaint},
  cta: {marginTop: 30},
});
