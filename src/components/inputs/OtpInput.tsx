import React, {useRef} from 'react';
import {
  NativeSyntheticEvent,
  StyleSheet,
  TextInput,
  TextInputKeyPressEventData,
  View,
} from 'react-native';
import {colors, radius, FONT_FAMILY} from '../../theme';

interface OtpInputProps {
  value: string;
  onChange: (next: string) => void;
  length?: number;
}

/** OTP entry with auto-advance and backspace-to-previous. Length comes from /picker/config. */
export function OtpInput({value, onChange, length = 4}: OtpInputProps) {
  const refs = useRef<Array<TextInput | null>>([]);

  const setDigit = (i: number, raw: string) => {
    const digit = raw.replace(/\D/g, '').slice(-1);
    const chars = value.split('');
    chars[i] = digit;
    const next = chars.join('').slice(0, length);
    onChange(next);
    if (digit && refs.current[i + 1]) {
      refs.current[i + 1]?.focus();
    }
  };

  const onKeyPress = (
    i: number,
    e: NativeSyntheticEvent<TextInputKeyPressEventData>,
  ) => {
    if (e.nativeEvent.key === 'Backspace' && !value[i] && refs.current[i - 1]) {
      refs.current[i - 1]?.focus();
    }
  };

  return (
    <View style={styles.row}>
      {[...Array(length)].map((_, i) => (
        <TextInput
          key={i}
          ref={el => {
            refs.current[i] = el;
          }}
          value={value[i] || ''}
          onChangeText={t => setDigit(i, t)}
          onKeyPress={e => onKeyPress(i, e)}
          keyboardType="number-pad"
          inputMode="numeric"
          maxLength={1}
          style={[
            styles.box,
            {borderColor: value[i] ? colors.primary : colors.inputBorder},
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', gap: 10},
  box: {
    flex: 1,
    minWidth: 40,
    height: 64,
    textAlign: 'center',
    fontFamily: FONT_FAMILY,
    fontWeight: '800',
    fontSize: 26,
    color: colors.primary,
    borderWidth: 1.5,
    borderRadius: radius.lg,
    backgroundColor: colors.fieldBg,
  },
});
