import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {AppText} from '../../components/common/AppText';
import {BackArrowIcon} from '../../components/common/Icons';
import {SegmentedProgress} from '../../components/feedback/ProgressBar';
import {colors} from '../../theme';

interface ObStepLayoutProps {
  step: number; // 1..6
  title: string;
  subtitle: string;
  onBack: () => void;
  children: React.ReactNode;
  /** sticky bottom CTA */
  footer: React.ReactNode;
  /** right accessory next to STEP label (e.g. docs count) */
  headerRight?: React.ReactNode;
}

const ONBOARDING_STEPS = 6;

/** Shared chrome for onboarding steps 1–6. */
export function ObStepLayout({
  step,
  title,
  subtitle,
  onBack,
  children,
  footer,
  headerRight,
}: ObStepLayoutProps) {
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.body}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <Pressable onPress={onBack} hitSlop={10} style={styles.backBtn}>
            <BackArrowIcon size={20} color={colors.textSecondary} />
          </Pressable>
          <View style={styles.progress}>
            <SegmentedProgress total={ONBOARDING_STEPS} filled={step} />
          </View>
          <View style={styles.stepRow}>
            <AppText style={styles.stepLabel}>
              STEP {step} OF {ONBOARDING_STEPS}
            </AppText>
            {headerRight}
          </View>
          <AppText style={styles.title}>{title}</AppText>
          <AppText style={styles.subtitle}>{subtitle}</AppText>
          <View style={styles.content}>{children}</View>
        </ScrollView>
        <View style={styles.footer}>{footer}</View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: colors.white},
  flex: {flex: 1},
  body: {paddingHorizontal: 24, paddingTop: 4, paddingBottom: 16, flexGrow: 1},
  backBtn: {alignSelf: 'flex-start', paddingVertical: 4},
  progress: {marginTop: 14, marginBottom: 22},
  stepRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stepLabel: {
    fontWeight: '400',
    fontSize: 12,
    color: colors.primary,
    letterSpacing: 0.5,
  },
  title: {
    fontWeight: '800',
    fontSize: 22,
    color: colors.inkStrong,
    letterSpacing: -0.4,
    marginTop: 6,
  },
  subtitle: {
    fontWeight: '400',
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 4,
  },
  content: {flex: 1, marginTop: 20},
  footer: {paddingHorizontal: 24, paddingBottom: 8, paddingTop: 8},
});
