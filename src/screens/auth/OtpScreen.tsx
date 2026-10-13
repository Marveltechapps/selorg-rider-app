import React, {useEffect, useState} from 'react';
import {StyleSheet, TouchableOpacity, View} from 'react-native';
import {Screen} from '../../components/common/Screen';
import {AppText} from '../../components/common/AppText';
import {OtpInput} from '../../components/inputs/OtpInput';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {TextButton} from '../../components/buttons/TextButton';
import {Banner} from '../../components/feedback/Banner';
import {BackArrowIcon, InfoIcon, WarningIcon} from '../../components/common/Icons';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {resetTo} from '../../navigation/navigationRef';
import {useRider} from '../../store/RiderContext';
import {otpTarget} from '../../store/selectors';
import {useAppConfig} from '../../hooks/useAppConfig';
import {colors} from '../../theme';
import {isValidOtp} from '../../utils/validation';
import type {RootStackParamList} from '../../types/navigation';

export function OtpScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const cfg = useAppConfig();
  const otpLength = cfg.otpLength;
  const [seconds, setSeconds] = useState(cfg.otpResendSeconds);
  const [resendMsg, setResendMsg] = useState('');
  const [resendFailed, setResendFailed] = useState(false);

  useEffect(() => {
    if (seconds <= 0) {
      return;
    }
    const t = setTimeout(() => setSeconds(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds]);

  const onVerify = async () => {
    if (state.authBusy) {
      return;
    }
    if (!isValidOtp(state.otp, otpLength)) {
      actions.patch({otpError: `Enter the ${otpLength}-digit numeric code`});
      return;
    }
    const result = await actions.verifyOtp();
    if (!result.ok) {
      return;
    }
    const route = (result.route || 'Main') as keyof RootStackParamList;
    resetTo(route);
  };

  const onResend = async () => {
    if (seconds > 0) {
      return;
    }
    setResendMsg('');
    setResendFailed(false);
    actions.patch({otp: '', otpError: ''});
    const result = await actions.resendOtp();
    if (!result.ok) {
      setResendFailed(true);
      setResendMsg(result.error || 'Unable to send OTP. Please try again.');
      return;
    }
    setSeconds(cfg.otpResendSeconds);
    setResendMsg('Code resent. Enter the new code sent to you.');
  };

  return (
    <Screen background={colors.white} contentContainerStyle={styles.scroll}>
      {/* Back button */}
      <TouchableOpacity
        style={styles.backBtn}
        onPress={() => {
          actions.resetOtp();
          nav.goBack();
        }}
        hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}>
        <BackArrowIcon size={22} color={colors.textSecondary} />
        <AppText style={styles.backLabel}>Back</AppText>
      </TouchableOpacity>

      {/* Centered content */}
      <View style={styles.center}>
        <AppText style={styles.title}>Verify OTP</AppText>
        <AppText style={styles.sub}>
          Enter the {otpLength}-digit code sent to{'\n'}
          <AppText style={styles.target}>{otpTarget(state)}</AppText>
        </AppText>

        <View style={styles.otpWrap}>
          <OtpInput value={state.otp} onChange={actions.setOtp} length={otpLength} />
        </View>

        {!!state.otpError && (
          <Banner
            tone="danger"
            icon={<WarningIcon size={15} color={colors.danger} />}
            text={
              state.loginNotFound && state.loginMethod === 'email'
                ? "We couldn't find an account for this email. Use Create Account, or go back and tap Create Rider Account."
                : state.loginNotFound
                ? "We couldn't find an account for this number. Use Create Account, or go back and tap Create Rider Account."
                : state.otpError
            }
            style={styles.err}
          />
        )}
        {state.loginNotFound && (
          <TextButton
            label="Switch to Create Account & verify"
            onPress={async () => {
              if (!isValidOtp(state.otp, otpLength)) {
                actions.patch({
                  otpError: `Enter the ${otpLength}-digit numeric code`,
                });
                return;
              }
              const result = await actions.verifyOtp('signup');
              if (!result.ok) {
                return;
              }
              const route = (result.route || 'ObWelcome') as keyof RootStackParamList;
              resetTo(route);
            }}
            color={colors.primaryText}
            weight="700"
            size={13}
            style={styles.switchSignup}
          />
        )}
        {!!resendMsg && (
          <Banner
            tone={resendFailed ? 'danger' : 'info'}
            icon={
              resendFailed
                ? <WarningIcon size={15} color={colors.danger} />
                : <InfoIcon size={15} color={colors.primaryText} />
            }
            text={resendMsg}
            style={styles.err}
          />
        )}

        <View style={styles.row}>
          <TextButton
            label={seconds > 0 ? `Resend in 0:${String(seconds).padStart(2, '0')}` : 'Resend code'}
            onPress={onResend}
            color={seconds > 0 ? colors.textFaint : colors.primaryText}
          />
        </View>

        <PrimaryButton
          label={state.authBusy ? 'Verifying…' : 'Verify & Continue'}
          onPress={onVerify}
          disabled={!isValidOtp(state.otp, otpLength)}
          loading={state.authBusy}
          style={styles.cta}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 28,
    paddingTop: 16,
    paddingBottom: 32,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    paddingTop: 8,
    paddingBottom: 8,
  },
  backLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    paddingBottom: 40,
  },
  title: {
    fontWeight: '800',
    fontSize: 22,
    color: colors.inkStrong,
    letterSpacing: -0.4,
    marginBottom: 6,
  },
  sub: {
    fontWeight: '400',
    fontSize: 14,
    color: colors.textMuted,
    lineHeight: 21,
  },
  target: {color: colors.inkStrong, fontWeight: '600'},
  otpWrap: {marginTop: 28},
  err: {marginTop: 12},
  switchSignup: {marginTop: 10},
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
  },
  cta: {marginTop: 24},
});
