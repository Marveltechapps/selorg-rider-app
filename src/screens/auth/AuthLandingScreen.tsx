import React from 'react';
import {Animated, Image, StyleSheet, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {GradientView} from '../../components/common/GradientView';
import {AppText} from '../../components/common/AppText';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {colors, radius} from '../../theme';
import {useScreenEnter} from '../../hooks/useScreenEnter';
import {openLegalPage} from '../../constants/legal';
import {brand} from '../../brand';

const logo = brand.assets.logo;

export function AuthLandingScreen() {
  const nav = useAppNavigation();
  const {actions} = useRider();
  const enter = useScreenEnter();

  return (
    <GradientView
      colors={['#ffffff', '#F1F7F1']}
      angle={180}
      style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <Animated.View style={[styles.body, enter]}>
          <View style={styles.hero}>
            <View style={styles.logoTile}>
              <Image source={logo} style={styles.logo} resizeMode="cover" />
            </View>
            <View style={styles.titleWrap}>
              <AppText style={styles.title}>{brand.appName}</AppText>
              <AppText style={styles.kicker}>DELIVERY PARTNER</AppText>
            </View>
          </View>

          <View style={styles.actions}>
            <PrimaryButton
              label="Log In"
              onPress={() => {
                actions.setAuthIntent('login');
                nav.navigate('Login');
              }}
              borderRadius={radius.xl}
            />
            <PrimaryButton
              label="Create Rider Account"
              variant="white"
              onPress={() => {
                actions.setAuthIntent('signup');
                nav.navigate('Login');
              }}
              borderRadius={radius.xl}
              style={styles.secondary}
            />
          </View>

          <AppText style={styles.legal}>
            By continuing you agree to {brand.displayName}'s{'\n'}
            <AppText style={styles.legalLink} onPress={() => { void openLegalPage('terms'); }}>
              Terms of Service
            </AppText>
            {' & '}
            <AppText style={styles.legalLink} onPress={() => { void openLegalPage('privacy'); }}>
              Privacy Policy
            </AppText>
          </AppText>
        </Animated.View>
      </SafeAreaView>
    </GradientView>
  );
}

const styles = StyleSheet.create({
  fill: {flex: 1},
  body: {flex: 1, paddingHorizontal: 28, paddingTop: 40, paddingBottom: 32},
  hero: {flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18},
  logoTile: {
    width: 132,
    height: 132,
    borderRadius: 32,
    overflow: 'hidden',
    shadowColor: colors.primary,
    shadowOpacity: 0.32,
    shadowRadius: 44,
    shadowOffset: {width: 0, height: 20},
    elevation: 10,
  },
  logo: {width: '100%', height: '100%'},
  titleWrap: {alignItems: 'center'},
  title: {
    fontWeight: '800',
    fontSize: 26,
    color: colors.inkStrong,
    letterSpacing: -0.5,
  },
  kicker: {
    fontWeight: '600',
    fontSize: 12,
    color: colors.primary,
    letterSpacing: 2.5,
    marginTop: 4,
  },
  actions: {gap: 12},
  secondary: {borderWidth: 1.5, borderColor: colors.borderStrong},
  legal: {
    textAlign: 'center',
    fontWeight: '400',
    fontSize: 11,
    color: colors.textFaint,
    marginTop: 20,
    lineHeight: 16,
  },
  legalLink: {
    fontWeight: '700',
    fontSize: 11,
    color: colors.primary,
    lineHeight: 16,
  },
});
