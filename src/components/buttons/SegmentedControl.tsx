import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {AppText} from '../common/AppText';
import {colors, radius, shadow} from '../../theme';

export interface SegOption {
  id: string;
  label: string;
}

interface SegmentedControlProps {
  options: SegOption[];
  value: string;
  onChange: (id: string) => void;
}

/** Login-method switcher — grey track with a white raised active pill. */
export function SegmentedControl({
  options,
  value,
  onChange,
}: SegmentedControlProps) {
  return (
    <View style={styles.track}>
      {options.map(o => {
        const on = o.id === value;
        return (
          <Pressable
            key={o.id}
            onPress={() => onChange(o.id)}
            style={[styles.pill, on && [styles.pillOn, shadow('sm')]]}>
            <AppText
              style={[
                styles.label,
                {
                  color: on ? colors.primaryText : colors.textMuted,
                  fontWeight: on ? '700' : '600',
                },
              ]}>
              {o.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    gap: 4,
    backgroundColor: colors.chipBg,
    borderRadius: radius.md,
    padding: 4,
  },
  pill: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 4,
    borderRadius: 9,
    alignItems: 'center',
  },
  pillOn: {backgroundColor: colors.white},
  label: {fontSize: 13},
});
