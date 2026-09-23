import React from 'react';
import {Animated, Image, ScrollView, StyleSheet, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {GradientView} from '../../components/common/GradientView';
import {AppText} from '../../components/common/AppText';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {
  UserIcon,
  ScooterIcon,
  BuildingIcon,
  DocumentIcon,
  GraduationIcon,
  ChevronRightIcon,
} from '../../components/common/Icons';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useScreenEnter} from '../../hooks/useScreenEnter';
import {colors, shadow} from '../../theme';

const OB_STEPS_UI = [
  {Icon: UserIcon, label: 'Personal details', n: '1'},
  {Icon: ScooterIcon, label: 'Vehicle information', n: '2'},
  {Icon: BuildingIcon, label: 'Choose your hub', n: '3'},
  {Icon: DocumentIcon, label: 'Upload documents', n: '4'},
  {Icon: GraduationIcon, label: 'Training & kit', n: '5'},
];

const logo = require('../../assets/images/selorg-logo.png');

export function ObWelcomeScreen() {
  const nav = useAppNavigation();
  const enter = useScreenEnter();

  return (
    <GradientView
      colors={['#ffffff', '#F1F7F1']}
      angle={180}
      style={styles.fill}>
      <SafeAreaView style={styles.fill} edges={['top', 'bottom']}>
        <ScrollView
          contentContainerStyle={styles.body}
          showsVerticalScrollIndicator={false}>
          <Animated.View style={[styles.inner, enter]}>
            <View style={styles.top}>
              <View style={styles.logoTile}>
                <Image source={logo} style={styles.logo} resizeMode="cover" />
              </View>
              <AppText style={styles.title}>
                Let's get you{'\n'}on the road
              </AppText>
              <AppText style={styles.copy}>
                Complete a quick 5-step setup to start earning as a Selorg
                delivery partner. Takes about 8 minutes.
              </AppText>
              <View style={styles.steps}>
                {OB_STEPS_UI.map(s => (
                  <View key={s.n} style={styles.step}>
                    <View style={styles.stepIcon}>
                      <s.Icon size={18} color={colors.primary} />
                    </View>
                    <AppText style={styles.stepLabel}>{s.label}</AppText>
                    <ChevronRightIcon size={16} color={colors.textFaint} />
                  </View>
                ))}
              </View>
            </View>
            <PrimaryButton
              label="Get Started"
              onPress={() => nav.navigate('ObPersonal')}
              style={styles.cta}
            />
          </Animated.View>
        </ScrollView>
      </SafeAreaView>
    </GradientView>
  );
}

const styles = StyleSheet.create({
  fill: {flex: 1},
  body: {flexGrow: 1, paddingHorizontal: 26, paddingVertical: 32},
  inner: {flex: 1, justifyContent: 'space-between'},
  top: {},
  logoTile: {
    width: 96,
    height: 96,
    borderRadius: 26,
    overflow: 'hidden',
    ...shadow('lg'),
  },
  logo: {width: '100%', height: '100%'},
  title: {
    fontWeight: '800',
    fontSize: 27,
    color: colors.inkStrong,
    letterSpacing: -0.6,
    marginTop: 24,
    lineHeight: 33,
  },
  copy: {
    fontWeight: '400',
    fontSize: 14,
    color: colors.textMuted,
    marginTop: 10,
    lineHeight: 22,
  },
  steps: {gap: 12, marginTop: 26},
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 13,
  },
  stepIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLabel: {flex: 1, fontWeight: '600', fontSize: 13, color: colors.ink},
  cta: {marginTop: 24},
});
