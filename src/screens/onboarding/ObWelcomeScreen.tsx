import React, {useState} from 'react';
import {
  Animated,
  Image,
  LayoutChangeEvent,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import {SafeAreaView, useSafeAreaInsets} from 'react-native-safe-area-context';
import {GradientView} from '../../components/common/GradientView';
import {AppText} from '../../components/common/AppText';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {
  UserIcon,
  ScooterIcon,
  BuildingIcon,
  DocumentIcon,
  GraduationIcon,
  BarChartIcon,
  BankIcon,
  HeadphonesIcon,
  ClockMiniIcon,
} from '../../components/common/Icons';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useScreenEnter} from '../../hooks/useScreenEnter';
import {colors, radius, shadow} from '../../theme';
import {brand} from '../../brand';

/** Onboarding stops, in the order `ObPersonal` walks the rider through. */
const OB_STEPS = [
  {Icon: UserIcon, label: 'Personal details', hint: 'Name, photo and contact'},
  {Icon: ScooterIcon, label: 'Vehicle information', hint: 'Type and registration'},
  {Icon: BuildingIcon, label: 'Choose your hub', hint: 'Where you pick up orders'},
  {Icon: DocumentIcon, label: 'Upload documents', hint: 'Licence, ID and vehicle papers'},
  {Icon: GraduationIcon, label: 'Training & kit', hint: 'Short video, then your kit'},
  {Icon: BankIcon, label: 'Bank details', hint: 'Account for weekly payouts'},
];

/**
 * Each highlight names something the app actually ships — the Earnings tab,
 * going online anytime, and in-app support — so the welcome screen never makes
 * a pay or perk promise the product cannot back up.
 */
const HIGHLIGHTS = [
  {Icon: BarChartIcon, label: 'Track every\npayout'},
  {Icon: ClockMiniIcon, label: 'Go online\nanytime'},
  {Icon: HeadphonesIcon, label: 'Support in\nthe app'},
];

const logo = brand.assets.logo;

export function ObWelcomeScreen() {
  const nav = useAppNavigation();
  const insets = useSafeAreaInsets();
  const enter = useScreenEnter();
  // The CTA is pinned over the list, so the scroll view has to reserve exactly
  // its height or the last setup step sits underneath it and cannot be read.
  const [footerH, setFooterH] = useState(0);
  const onFooterLayout = (e: LayoutChangeEvent) =>
    setFooterH(e.nativeEvent.layout.height);

  return (
    <View style={styles.fill}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          {paddingBottom: footerH + 16},
        ]}
        showsVerticalScrollIndicator={false}
        bounces={false}>
        <Animated.View style={enter}>
          {/* hero */}
          <GradientView
            colors={[colors.primary, colors.primaryDark]}
            angle={160}
            style={[styles.hero, {paddingTop: insets.top + 28}]}>
            <View style={styles.logoTile}>
              <Image source={logo} style={styles.logo} resizeMode="cover" />
            </View>
            <AppText style={styles.eyebrow}>{`${brand.displayName.toUpperCase()} DELIVERY PARTNER`}</AppText>
            <AppText style={styles.title}>
              Welcome aboard.{'\n'}Let's set you up.
            </AppText>
            <AppText style={styles.heroCopy}>
              Finish a short setup and you can start accepting delivery orders
              from your hub.
            </AppText>
          </GradientView>

          {/* highlight strip, lifted over the hero edge */}
          <View style={styles.highlights}>
            {HIGHLIGHTS.map(h => (
              <View key={h.label} style={styles.highlight}>
                <View style={styles.highlightIcon}>
                  <h.Icon size={17} color={colors.primary} />
                </View>
                <AppText style={styles.highlightLabel}>{h.label}</AppText>
              </View>
            ))}
          </View>

          {/* steps */}
          <View style={styles.body}>
            <View style={styles.sectionHead}>
              <AppText style={styles.sectionTitle}>Your setup steps</AppText>
              <View style={styles.timeChip}>
                <ClockMiniIcon size={12} color={colors.primary} />
                <AppText style={styles.timeChipText}>About 8 min</AppText>
              </View>
            </View>

            <View style={styles.steps}>
              {OB_STEPS.map((s, i) => (
                <View key={s.label} style={styles.step}>
                  <View style={styles.stepRail}>
                    <View style={styles.stepNum}>
                      <AppText style={styles.stepNumText}>{i + 1}</AppText>
                    </View>
                    {i < OB_STEPS.length - 1 && (
                      <View style={styles.stepConnector} />
                    )}
                  </View>
                  <View style={styles.stepCard}>
                    <View style={styles.stepIcon}>
                      <s.Icon size={17} color={colors.primary} />
                    </View>
                    <View style={styles.stepText}>
                      <AppText style={styles.stepLabel}>{s.label}</AppText>
                      <AppText style={styles.stepHint}>{s.hint}</AppText>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </Animated.View>
      </ScrollView>

      {/* pinned CTA */}
      <SafeAreaView
        edges={['bottom']}
        onLayout={onFooterLayout}
        style={styles.footerSafe}>
        <View style={styles.footer}>
          <PrimaryButton
            label="Get Started"
            onPress={() => nav.navigate('ObPersonal')}
          />
          <AppText style={styles.footNote}>
            Your progress is saved — you can finish this later.
          </AppText>
        </View>
      </SafeAreaView>
    </View>
  );
}

const HIGHLIGHT_LIFT = 26;

const styles = StyleSheet.create({
  fill: {flex: 1, backgroundColor: colors.screen},
  // paddingBottom is applied inline from the measured footer height.
  scroll: {},

  hero: {
    paddingHorizontal: 24,
    paddingBottom: 30 + HIGHLIGHT_LIFT,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  logoTile: {
    width: 64,
    height: 64,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: colors.white,
    ...shadow('lg'),
  },
  logo: {width: '100%', height: '100%'},
  eyebrow: {
    fontWeight: '700',
    fontSize: 10,
    color: colors.onPrimarySoft,
    letterSpacing: 1.4,
    marginTop: 20,
  },
  title: {
    fontWeight: '800',
    fontSize: 27,
    color: colors.white,
    letterSpacing: -0.6,
    lineHeight: 34,
    marginTop: 8,
  },
  heroCopy: {
    fontWeight: '400',
    fontSize: 13.5,
    color: colors.onPrimarySoft,
    lineHeight: 21,
    marginTop: 10,
  },

  highlights: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 20,
    marginTop: -HIGHLIGHT_LIFT,
  },
  highlight: {
    flex: 1,
    alignItems: 'center',
    gap: 7,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    paddingVertical: 13,
    paddingHorizontal: 6,
    ...shadow('sm'),
  },
  highlightIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlightLabel: {
    fontWeight: '600',
    fontSize: 11,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 15,
  },

  body: {paddingHorizontal: 20, marginTop: 26},
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {fontWeight: '700', fontSize: 15, color: colors.ink},
  timeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primaryTint08,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: radius.pill,
    paddingVertical: 4,
    paddingHorizontal: 9,
  },
  timeChipText: {fontWeight: '700', fontSize: 11, color: colors.primary},

  steps: {marginTop: 14},
  step: {flexDirection: 'row', gap: 12},
  // Fixed-width rail keeps the number badges and the connector on one axis.
  stepRail: {width: 26, alignItems: 'center'},
  stepNum: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumText: {fontWeight: '800', fontSize: 12, color: colors.white},
  stepConnector: {
    flex: 1,
    width: 2,
    backgroundColor: colors.primaryTint12,
    marginVertical: 4,
  },
  stepCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    padding: 13,
    marginBottom: 10,
  },
  stepIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: colors.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: {flex: 1},
  stepLabel: {fontWeight: '700', fontSize: 13, color: colors.ink},
  stepHint: {
    fontWeight: '400',
    fontSize: 11.5,
    color: colors.textMuted,
    marginTop: 2,
  },

  footerSafe: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.card,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 10,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  footNote: {
    fontWeight: '400',
    fontSize: 11.5,
    color: colors.textFaint,
    textAlign: 'center',
    marginTop: 10,
  },
});
