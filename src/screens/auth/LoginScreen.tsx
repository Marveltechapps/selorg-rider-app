import React, {useEffect, useState} from 'react';
import {
  Animated,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {GradientView} from '../../components/common/GradientView';
import {AppText} from '../../components/common/AppText';
import {SegmentedControl} from '../../components/buttons/SegmentedControl';
import {PhoneInput} from '../../components/inputs/PhoneInput';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {TextButton} from '../../components/buttons/TextButton';
import {Banner} from '../../components/feedback/Banner';
import {
  MailIcon,
  InfoIcon,
  WarningIcon,
} from '../../components/common/Icons';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {useScreenEnter} from '../../hooks/useScreenEnter';
import {useAppConfig} from '../../hooks/useAppConfig';
import {useResponsiveLayout} from '../../hooks/useResponsiveLayout';
import {authTargetError} from '../../utils/validation';
import {colors, radius, shadow, FONT_FAMILY} from '../../theme';
import {brand} from '../../brand';

const logo = brand.assets.logo;

const METHODS = [
  {id: 'mobile', label: 'Mobile'},
  {id: 'whatsapp', label: 'WhatsApp'},
  {id: 'email', label: 'Email'},
];

export function LoginScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const enter = useScreenEnter();
  const cfg = useAppConfig();
  const layout = useResponsiveLayout();
  const [sendError, setSendError] = useState('');

  const methods = cfg.emailLoginEnabled
    ? METHODS
    : METHODS.filter(m => m.id !== 'email');
  const isEmail = state.loginMethod === 'email' && cfg.emailLoginEnabled;
  const fieldError = authTargetError(state.loginMethod, state.email, state.phone);

  const title =
    state.authIntent === 'signup'
      ? 'Create your rider account'
      : 'Sign in to ride';
  const subtitle = isEmail
    ? "We'll email you a one-time code"
    : state.loginMethod === 'whatsapp'
    ? "We'll send a one-time code on WhatsApp"
    : "We'll send a one-time code by SMS";
  const fieldLabel = isEmail
    ? 'Email Address'
    : state.loginMethod === 'whatsapp'
    ? 'WhatsApp Number'
    : 'Mobile Number';
  const hint = state.loginNotFound
    ? isEmail
      ? "We couldn't find an account for this email. Try Create Account instead."
      : "We couldn't find an account for this number. Try Create Account instead."
    : state.authIntent === 'signup'
    ? isEmail
      ? "We'll send a verification code to this email address."
      : "We'll send a one-time code to this number."
    : isEmail
    ? 'Enter the email linked to your rider account.'
    : "We'll send a one-time code to this number.";
  const sendLabel =
    state.loginMethod === 'whatsapp' ? 'Send code on WhatsApp' : 'Send OTP';

  useEffect(() => {
    if (!cfg.emailLoginEnabled && state.loginMethod === 'email') {
      actions.setLoginMethod('mobile');
    }
  }, [actions, cfg.emailLoginEnabled, state.loginMethod]);

  const onSend = async () => {
    if (state.authBusy) {
      return;
    }
    if (fieldError) {
      setSendError(fieldError);
      return;
    }
    setSendError('');
    const result = await actions.sendOtp();
    if (!result.ok) {
      setSendError(result.error || 'Unable to send OTP. Please try again.');
      return;
    }
    actions.resetOtp();
    nav.navigate('Otp');
  };

  return (
    <GradientView
      colors={['#ffffff', '#F1F7F1']}
      angle={180}
      style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <KeyboardAvoidingView
          style={styles.fill}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={[
              styles.scroll,
              layout.columns >= 2 && styles.scrollWide,
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <Animated.View style={[enter, layout.columns >= 2 && styles.wideRow]}>
              <View style={[styles.logoWrap, layout.columns >= 2 && styles.widePane]}>
                <View style={styles.logoTile}>
                  <Image source={logo} style={styles.logo} resizeMode="cover" />
                </View>
              </View>

              <View style={[styles.card, layout.columns >= 2 && styles.widePane]}>
                <AppText style={styles.title}>{title}</AppText>
                <AppText style={styles.subtitle}>{subtitle}</AppText>

                <AppText style={styles.label}>Choose login method</AppText>
                <SegmentedControl
                  options={methods}
                  value={state.loginMethod}
                  onChange={id => actions.setLoginMethod(id as never)}
                />

                <AppText style={styles.label}>{fieldLabel}</AppText>
                {isEmail ? (
                  <View style={styles.emailRow}>
                    <MailIcon size={18} color={colors.textFaint} />
                    <View style={styles.divider} />
                    <TextInput
                      value={state.email}
                      onChangeText={actions.setEmail}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      placeholder="you@example.com"
                      placeholderTextColor={colors.textFaint}
                      style={styles.emailInput}
                    />
                  </View>
                ) : (
                  <PhoneInput
                    value={state.phone}
                    onChangeText={actions.setPhone}
                  />
                )}

                <Banner
                  tone="info"
                  icon={<InfoIcon size={15} color={colors.primary} />}
                  text={hint}
                  style={styles.hint}
                />
                {!!sendError && (
                  <Banner
                    tone="danger"
                    icon={<WarningIcon size={15} color={colors.danger} />}
                    text={sendError}
                    style={styles.hint}
                  />
                )}

                <PrimaryButton
                  label={state.authBusy ? 'Sending…' : sendLabel}
                  onPress={onSend}
                  disabled={!!fieldError}
                  loading={state.authBusy}
                  height={52}
                  style={styles.send}
                />
                <TextButton
                  label={
                    state.authIntent === 'signup'
                      ? 'Already have an account? Log in'
                      : 'New rider? Create account'
                  }
                  onPress={actions.toggleAuthIntent}
                  align="center"
                  weight="600"
                  size={12}
                  style={styles.switch}
                />
              </View>
            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </GradientView>
  );
}

const styles = StyleSheet.create({
  fill: {flex: 1},
  scroll: {
    paddingHorizontal: 28,
    paddingTop: 0,
    paddingBottom: 32,
    flexGrow: 1,
    justifyContent: 'center',
    width: '100%',
  },
  scrollWide: {paddingHorizontal: 40},
  wideRow: {flexDirection: 'row', alignItems: 'center', gap: 36, width: '100%'},
  widePane: {flex: 1, minWidth: 0},
  logoWrap: {alignItems: 'center', marginBottom: 24, marginTop: 0},
  logoTile: {
    width: 88,
    height: 88,
    borderRadius: 24,
    overflow: 'hidden',
    ...shadow('lg'),
  },
  logo: {width: '100%', height: '100%'},
  card: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xxl,
    padding: 22,
    ...shadow('lg'),
  },
  title: {fontWeight: '700', fontSize: 18, color: colors.inkStrong},
  subtitle: {
    fontWeight: '400',
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 4,
  },
  label: {
    fontFamily: FONT_FAMILY,
    fontWeight: '700',
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 16,
    marginBottom: 8,
  },
  emailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderColor: colors.inputBorder,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    backgroundColor: colors.fieldBg,
  },
  divider: {width: 1, height: 22, backgroundColor: colors.neutralTile},
  emailInput: {
    flex: 1,
    fontFamily: FONT_FAMILY,
    fontWeight: '600',
    fontSize: 16,
    color: colors.inkStrong,
    paddingVertical: 14,
  },
  hint: {marginTop: 14},
  send: {marginTop: 18},
  switch: {marginTop: 12},
});
