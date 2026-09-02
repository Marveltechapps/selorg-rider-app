import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {AppText} from '../common/AppText';
import {BottomSheet} from './BottomSheet';
import {SheetHeading} from './SheetHeading';
import {RadioDot} from '../inputs/RadioDot';
import {PrimaryButton} from '../buttons/PrimaryButton';
import {useRider} from '../../store/RiderContext';
import {SLOTS} from '../../mock';
import {colors, radius} from '../../theme';

/** Home → "Select a shift to start" sheet. */
export function ShiftSelectSheet() {
  const {state, actions} = useRider();
  return (
    <BottomSheet
      visible={state.shiftSheetOpen}
      onClose={actions.closeShiftSheet}>
      <SheetHeading
        title="Select a shift to start"
        subtitle="Pick the slot you're working now to go online"
      />
      <View style={styles.list}>
        {SLOTS.map(sl => {
          const sel = state.pickedShiftId === sl.id;
          return (
            <Pressable
              key={sl.id}
              onPress={() => actions.pickShift(sl.id)}
              style={[
                styles.row,
                {
                  borderColor: sel ? colors.primary : colors.border,
                  backgroundColor: sel ? colors.primaryTint06 : colors.white,
                },
              ]}>
              <View style={styles.textCol}>
                <AppText style={styles.time}>{sl.time}</AppText>
                <AppText style={styles.pay}>{sl.pay}</AppText>
              </View>
              <RadioDot selected={sel} />
            </Pressable>
          );
        })}
      </View>
      <PrimaryButton
        label="Start Working"
        onPress={actions.startShift}
        disabled={!state.pickedShiftId}
        height={52}
        borderRadius={radius.lg}
        style={styles.cta}
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  list: {gap: 10, marginTop: 16},
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: radius.lg,
    borderWidth: 1.5,
  },
  textCol: {flex: 1, minWidth: 0},
  time: {fontWeight: '700', fontSize: 14, color: colors.ink},
  pay: {fontWeight: '400', fontSize: 11, color: colors.textFaint, marginTop: 2},
  cta: {marginTop: 18},
});
