import React from 'react';
import {StatusBar, StyleSheet, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {AppText} from '../common/AppText';
import {BigCheckIcon} from '../common/Icons';
import {GradientView} from '../common/GradientView';
import {PopIn} from './PopIn';
import {colors, spacing} from '../../theme';

interface SuccessScreenProps {
  gradient: string[];
  title: string;
  subtitle?: string;
  /** central content block below the heading (earnings card / batch summary) */
  body?: React.ReactNode;
  /** bottom CTA */
  footer: React.ReactNode;
  onDark?: boolean;
}

/** Full-bleed gradient success layout — Complete / ObDone / BulkComplete. */
export function SuccessScreen({
  gradient,
  title,
  subtitle,
  body,
  footer,
}: SuccessScreenProps) {
  return (
    <GradientView colors={gradient} angle={180} style={styles.fill}>
      <StatusBar
        barStyle="light-content"
        translucent
        backgroundColor="transparent"
      />
      <SafeAreaView style={styles.fill} edges={['top', 'bottom']}>
        <View style={styles.center}>
          <PopIn style={styles.checkTile}>
            <BigCheckIcon size={52} />
          </PopIn>
          <AppText style={styles.title}>{title}</AppText>
          {!!subtitle && <AppText style={styles.sub}>{subtitle}</AppText>}
          {body}
        </View>
        <View style={styles.footer}>{footer}</View>
      </SafeAreaView>
    </GradientView>
  );
}

const styles = StyleSheet.create({
  fill: {flex: 1},
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  checkTile: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: colors.white,
    fontWeight: '800',
    fontSize: 26,
    marginTop: 22,
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  sub: {
    color: colors.onPrimarySoft,
    fontWeight: '400',
    fontSize: 14,
    marginTop: 6,
    lineHeight: 22,
    textAlign: 'center',
  },
  footer: {padding: spacing.lg},
});
