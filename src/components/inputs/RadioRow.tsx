import React from 'react';
import {Pressable, StyleProp, StyleSheet, View, ViewStyle} from 'react-native';
import {AppText} from '../common/AppText';
import {SmartphoneIcon, BankIcon, CreditCardIcon} from '../common/Icons';
import {RadioDot} from './RadioDot';
import {colors, radius} from '../../theme';

interface RadioRowProps {
  title: string;
  subtitle?: string;
  selected: boolean;
  onPress: () => void;
  /** leading emoji tile (pay-method rows) */
  icon?: string;
  iconBg?: string;
  /** trailing accessory shown right of the radio (e.g. hub distance) */
  trailing?: React.ReactNode;
  /** accent for selection (green default, red for bulk exception) */
  accent?: string;
  /** put the radio on the left (hub list) instead of the right */
  radioLeft?: boolean;
  style?: StyleProp<ViewStyle>;
  titleWeight?: '600' | '700';
}

function PayIcon({id, size}: {id: string; size: number}) {
  const p = {size, color: colors.primaryText};
  switch (id) {
    case 'smartphone': return <SmartphoneIcon {...p} />;
    case 'bank': return <BankIcon {...p} />;
    case 'card': return <CreditCardIcon {...p} />;
    default: return null;
  }
}

/** Selectable row used across hub / pay-method / cancel / language / shift / exception lists. */
export function RadioRow({
  title,
  subtitle,
  selected,
  onPress,
  icon,
  iconBg = colors.primaryTint,
  trailing,
  accent = colors.primaryText,
  radioLeft = false,
  style,
  titleWeight = '700',
}: RadioRowProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({pressed}) => [
        styles.row,
        {
          borderColor: selected ? accent : colors.border,
          backgroundColor: selected
            ? accent === colors.danger
              ? colors.dangerBg
              : colors.primaryTint06
            : colors.white,
          opacity: pressed ? 0.9 : 1,
        },
        style,
      ]}>
      {radioLeft && <RadioDot selected={selected} color={accent} />}
      {icon && (
        <View style={[styles.iconTile, {backgroundColor: iconBg}]}>
          <PayIcon id={icon} size={17} />
        </View>
      )}
      <View style={styles.textCol}>
        <AppText style={[styles.title, {fontWeight: titleWeight}]}>
          {title}
        </AppText>
        {!!subtitle && <AppText style={styles.sub}>{subtitle}</AppText>}
      </View>
      {trailing}
      {!radioLeft && <RadioDot selected={selected} color={accent} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: radius.lg,
    borderWidth: 1.5,
  },
  iconTile: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: {flex: 1, minWidth: 0},
  title: {fontSize: 13, color: colors.ink},
  sub: {fontSize: 11, color: colors.textFaint, marginTop: 2},
});
