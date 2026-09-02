import React from 'react';
import {StyleSheet, TextInput, View} from 'react-native';
import {AppText} from '../common/AppText';
import {colors, radius, FONT_FAMILY} from '../../theme';

interface PhoneInputProps {
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
}

/** "+91" prefix + divider + numeric field (Login / phone method). */
export function PhoneInput({
  value,
  onChangeText,
  placeholder = '10-digit number',
}: PhoneInputProps) {
  return (
    <View style={styles.wrap}>
      <AppText style={styles.prefix}>+91</AppText>
      <View style={styles.divider} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        keyboardType="number-pad"
        inputMode="numeric"
        placeholder={placeholder}
        placeholderTextColor={colors.textFaint}
        maxLength={10}
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderColor: colors.inputBorder,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    backgroundColor: colors.fieldBg,
  },
  prefix: {
    fontFamily: FONT_FAMILY,
    fontWeight: '700',
    fontSize: 15,
    color: colors.inkStrong,
  },
  divider: {width: 1, height: 22, backgroundColor: colors.neutralTile},
  input: {
    flex: 1,
    fontFamily: FONT_FAMILY,
    fontWeight: '600',
    fontSize: 16,
    color: colors.inkStrong,
    paddingVertical: 14,
    letterSpacing: 1,
  },
});
