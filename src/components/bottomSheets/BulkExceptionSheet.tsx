import React, {useEffect, useState} from 'react';
import {StyleSheet, TextInput, View} from 'react-native';
import {AppText} from '../common/AppText';
import {BottomSheet} from './BottomSheet';
import {SheetHeading} from './SheetHeading';
import {RadioRow} from '../inputs/RadioRow';
import {PrimaryButton} from '../buttons/PrimaryButton';
import {OutlineButton} from '../buttons/OutlineButton';
import {useRider} from '../../store/RiderContext';
import {bulkApi, completedSummaryFrom} from '../../services/api/bulkApi';
import {configApi} from '../../services/api/configApi';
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
  const [reasons, setReasons] = useState(BULK_EXCEPTION_REASONS);
  const [failError, setFailError] = useState('');

  useEffect(() => {
    if (!state.bulkExceptionOpen) {
      return;
    }
    let cancelled = false;
    (async () => {
      const result = await configApi.getCancelReasons('bulk');
      if (cancelled || !result.ok || !result.data?.reasons?.length) {
        return;
      }
      setReasons(
        result.data.reasons.map(r => ({
          id: r.id as (typeof BULK_EXCEPTION_REASONS)[number]['id'],
          label: r.label,
        })),
      );
    })();
    return () => {
      cancelled = true;
    };
  }, [state.bulkExceptionOpen]);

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
        {reasons.map(r => (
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
          onPress={async () => {
            const target = state.bulkExceptionTarget;
            if (target == null) {
              return;
            }
            const stopId = state.bulkOrders[target]?.id;
            if (!stopId || !state.bulkExceptionReason) {
              return;
            }
            setFailError('');
            const wasCurrent = target === bulkCurrentIdx(state);
            const result = await bulkApi.markFailed(
              stopId,
              state.bulkExceptionReason,
              state.bulkExceptionNote.trim() || undefined,
            );
            if (!result.ok) {
              setFailError(result.error || 'Could not mark this stop as failed');
              return;
            }
            const willFinish =
              Object.keys({...state.bulkStatuses, [target]: 'failed'}).length ===
              state.bulkOrders.length;
            const summary = completedSummaryFrom(result.data);
            if (summary) {
              actions.patch({bulkSummary: summary});
            }
            actions.confirmException();
            if (willFinish) {
              navigate('BulkComplete');
            } else if (wasCurrent) {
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
      {!!failError && <AppText style={styles.failError}>{failError}</AppText>}
      <AppText style={styles.spacer} />
    </BottomSheet>
  );
}

function bulkCurrentIdx(s: ReturnType<typeof useRider>['state']): number {
  const total = s.bulkOrders.length || 0;
  for (let i = 0; i < total; i += 1) {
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
  failError: {
    fontWeight: '600',
    fontSize: 12,
    color: colors.danger,
    marginTop: 10,
    textAlign: 'center',
  },
  spacer: {height: 4},
});
