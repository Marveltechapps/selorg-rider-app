import React from 'react';
import {StyleSheet, TextInput, View} from 'react-native';
import {AppText} from '../common/AppText';
import {BottomSheet} from './BottomSheet';
import {SheetHeading} from './SheetHeading';
import {RadioRow} from '../inputs/RadioRow';
import {PrimaryButton} from '../buttons/PrimaryButton';
import {OutlineButton} from '../buttons/OutlineButton';
import {useRider} from '../../store/RiderContext';
import {BULK_EXCEPTION_REASONS} from '../../mock';
import {navigate} from '../../navigation/navigationRef';
import {colors, radius, FONT_FAMILY} from '../../theme';

/** BulkActive / BulkStopDetail → "Delivery issue" sheet. */
export function BulkExceptionSheet() {
  const {state, actions} = useRider();
  const valid =
    !!state.bulkExceptionReason &&
    (state.bulkExceptionReason !== 'other' ||
      state.bulkExceptionNote.trim().length > 0);

  return (
    <BottomSheet
      visible={state.bulkExceptionOpen}
      onClose={actions.closeException}
      scroll>
      <SheetHeading
        title="Delivery issue"
        subtitle="This stop will be marked failed and skipped for now"
      />
      <View style={styles.list}>
        {BULK_EXCEPTION_REASONS.map(r => (
          <RadioRow
            key={r.id}
            title={r.label}
            selected={state.bulkExceptionReason === r.id}
            onPress={() => actions.setExceptionReason(r.id)}
            accent={colors.danger}
            titleWeight="700"
          />
        ))}
      </View>
      {state.bulkExceptionReason === 'other' && (
        <TextInput
          value={state.bulkExceptionNote}
          onChangeText={actions.setExceptionNote}
          placeholder="Add a short note (required)"
          placeholderTextColor={colors.textFaint}
          multiline
          style={styles.note}
        />
      )}
      <View style={styles.actionRow}>
        <OutlineButton
          label="Cancel"
          tone="neutral"
          onPress={actions.closeException}
          style={styles.half}
        />
        <PrimaryButton
          label="Mark Failed"
          onPress={() => {
            const wasCurrent =
              state.bulkExceptionTarget === bulkCurrentIdx(state);
            actions.confirmException();
            if (wasCurrent) {
              navigate('BulkActive');
            }
          }}
          disabled={!valid}
          height={52}
          borderRadius={radius.lg}
          style={[
            styles.half,
            {backgroundColor: valid ? colors.danger : colors.dangerDisabled2},
          ]}
        />
      </View>
      <AppText style={styles.spacer} />
    </BottomSheet>
  );
}

function bulkCurrentIdx(s: ReturnType<typeof useRider>['state']): number {
  // first stop without a resolved status
  for (let i = 0; i < 10; i += 1) {
    if (!s.bulkStatuses[i]) {
      return i;
    }
  }
  return -1;
}

const styles = StyleSheet.create({
  list: {gap: 9, marginTop: 16},
  note: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: 13,
    fontFamily: FONT_FAMILY,
    fontSize: 13,
    color: colors.ink,
    backgroundColor: colors.fieldBg,
    marginTop: 12,
    minHeight: 60,
    textAlignVertical: 'top',
  },
  actionRow: {flexDirection: 'row', gap: 10, marginTop: 18},
  half: {flex: 1, width: undefined},
  spacer: {height: 4},
});
