import React, {useRef} from 'react';
import {
  Animated,
  NativeSyntheticEvent,
  StyleSheet,
  TextInput,
  TextInputKeyPressEventData,
  useWindowDimensions,
  View,
} from 'react-native';
import {colors, radius, FONT_FAMILY} from '../../theme';
import {otpCellMetrics} from '../../utils/responsiveLayout';

interface OtpInputProps {
  value: string;
  onChange: (next: string) => void;
  length?: number;
}

export function OtpInput({value, onChange, length = 4}: OtpInputProps) {
  const {width} = useWindowDimensions();
  const cell = otpCellMetrics(width, length);
  const refs = useRef<Array<TextInput | null>>([]);
  const scales = useRef(
    Array.from({length}, () => new Animated.Value(1)),
  ).current;

  const popBox = (i: number) => {
    Animated.sequence([
      Animated.timing(scales[i], {
        toValue: 1.12,
        duration: 80,
        useNativeDriver: true,
      }),
      Animated.timing(scales[i], {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const setDigit = (i: number, raw: string) => {
    const digit = raw.replace(/\D/g, '').slice(-1);
    const chars = value.split('');
    chars[i] = digit;
    const next = chars.join('').slice(0, length);
    onChange(next);
    if (digit) {
      popBox(i);
      if (refs.current[i + 1]) {
        refs.current[i + 1]?.focus();
      }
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
    <View style={[styles.row, width >= 600 && styles.rowCapped]}>
      {[...Array(length)].map((_, i) => (
        <Animated.View
          key={i}
          style={[
            styles.boxWrap,
            width >= 600 ? {flex: 0, width: cell.width} : null,
            {transform: [{scale: scales[i]}]},
          ]}>
          <TextInput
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
              {height: cell.height, fontSize: cell.fontSize},
              value[i]
                ? styles.boxFilled
                : styles.boxEmpty,
            ]}
          />
        </Animated.View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', gap: 12},
  rowCapped: {justifyContent: 'center'},
  boxWrap: {flex: 1},
  box: {
    width: '100%',
    height: 64,
    textAlign: 'center',
    fontFamily: FONT_FAMILY,
    fontWeight: '800',
    fontSize: 26,
    borderWidth: 1.5,
    borderRadius: radius.lg,
  },
  boxEmpty: {
    color: colors.primary,
    borderColor: colors.inputBorder,
    backgroundColor: colors.fieldBg,
  },
  boxFilled: {
    color: colors.primary,
    borderColor: colors.primary,
    backgroundColor: colors.primaryTint08 ?? '#EAF5EA',
  },
});
