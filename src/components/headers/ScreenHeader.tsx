import React from 'react';
import {Pressable, StyleProp, StyleSheet, View, ViewStyle} from 'react-native';
import {AppText} from '../common/AppText';
import {BackArrowIcon} from '../common/Icons';
import {colors} from '../../theme';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  /** right-aligned accessory */
  right?: React.ReactNode;
  /** hairline divider under the header */
  bordered?: boolean;
  /** compact left "‹" glyph vs "‹ Back" style; both use the chevron glyph */
  style?: StyleProp<ViewStyle>;
}

/** "‹ + title (+ subtitle)" bar used on most secondary screens. */
export function ScreenHeader({
  title,
  subtitle,
  onBack,
  right,
  bordered,
  style,
}: ScreenHeaderProps) {
  return (
    <View style={[styles.wrap, bordered && styles.bordered, style]}>
      {onBack && (
        <Pressable onPress={onBack} hitSlop={10} style={styles.backBtn}>
          <BackArrowIcon size={20} color={colors.textSecondary} />
        </Pressable>
      )}
      <View style={styles.textCol}>
        <AppText style={styles.title}>{title}</AppText>
        {!!subtitle && <AppText style={styles.subtitle}>{subtitle}</AppText>}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 4,
  },
  bordered: {
    paddingHorizontal: 0,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  backBtn: {paddingVertical: 4, paddingHorizontal: 4},
  textCol: {flex: 1},
  title: {fontWeight: '700', fontSize: 18, color: colors.inkStrong},
  subtitle: {
    fontWeight: '400',
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
});
