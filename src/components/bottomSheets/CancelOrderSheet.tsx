import React from 'react';
import {StyleSheet, TextInput, View} from 'react-native';
import {AppText} from '../common/AppText';
import {PopIn} from '../feedback/PopIn';
import {CrossIcon} from '../common/Icons';
import {BottomSheet} from './BottomSheet';
import {SheetHeading} from './SheetHeading';
import {RadioRow} from '../inputs/RadioRow';
import {PrimaryButton} from '../buttons/PrimaryButton';
import {OutlineButton} from '../buttons/OutlineButton';
import {useRider} from '../../store/RiderContext';
import {activeOrder} from '../../store/selectors';
import {CANCEL_REASONS} from '../../mock';
import {navigate} from '../../navigation/navigationRef';
import {colors, radius, FONT_FAMILY} from '../../theme';

const CANCEL_LABELS: Record<string, string> = {
  unreachable: 'Customer not reachable',
  refused: 'Customer refused delivery',
  address: 'Wrong or incomplete address',
  asked: 'Customer asked to cancel',
  vehicle: 'Vehicle breakdown / safety issue',
  other: 'Other reason',
};

/** Nav → "Cancel order" sheet (reason form + cancelled state). */
export function CancelOrderSheet() {
  const {state, actions} = useRider();
  const open = state.cancelStage === 'form' || state.cancelStage === 'done';
  const num = activeOrder(state).num;
  const valid =
    !!state.cancelReason &&
    (state.cancelReason !== 'other' || state.cancelNote.trim().length > 0);

  const reasonLabel =
    state.cancelReason === 'other'
      ? state.cancelNote || 'Other reason'
      : CANCEL_LABELS[state.cancelReason || ''] || '—';

  return (
    <BottomSheet visible={open} onClose={actions.closeCancel} scroll>
      {state.cancelStage === 'form' && (
        <>
          <SheetHeading
            title={`Cancel order ${num}?`}
            subtitle="Choose a reason. Frequent cancellations may affect your rating."
          />
          <View style={styles.list}>
            {CANCEL_REASONS.map(r => (
              <RadioRow
                key={r.id}
                title={r.label}
                subtitle={r.sub}
                selected={state.cancelReason === r.id}
                onPress={() => actions.setCancelReason(r.id)}
              />
            ))}
          </View>
          {state.cancelReason === 'other' && (
            <TextInput
              value={state.cancelNote}
              onChangeText={actions.setCancelNote}
              placeholder="Add a short note for support (required)"
              placeholderTextColor={colors.textFaint}
              multiline
              style={styles.note}
            />
          )}
          <View style={styles.actionRow}>
            <OutlineButton
              label="Keep order"
              tone="neutral"
              onPress={actions.closeCancel}
              style={styles.half}
            />
            <PrimaryButton
              label="Cancel order"
              onPress={actions.confirmCancel}
              disabled={!valid}
              height={52}
              borderRadius={radius.lg}
              style={[
                styles.half,
                {
                  backgroundColor: valid
                    ? colors.danger
                    : colors.dangerDisabled,
                },
              ]}
            />
          </View>
        </>
      )}

      {state.cancelStage === 'done' && (
        <View style={styles.doneWrap}>
          <PopIn style={styles.doneIcon}>
            <CrossIcon size={34} />
          </PopIn>
          <AppText style={styles.doneTitle}>Order cancelled</AppText>
          <AppText style={styles.doneBody}>
            {num} has been returned to the hub for reassignment.
          </AppText>
          <View style={styles.reasonCard}>
            <AppText style={styles.reasonLabel}>Reason</AppText>
            <AppText style={styles.reasonValue}>{reasonLabel}</AppText>
          </View>
          <PrimaryButton
            label="Back to Orders"
            onPress={() => {
              actions.finishCancel();
              navigate('Main', {screen: 'Orders'} as never);
            }}
            height={52}
            borderRadius={radius.lg}
            style={styles.cta}
          />
        </View>
      )}
    </BottomSheet>
  );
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
    minHeight: 66,
    textAlignVertical: 'top',
  },
  actionRow: {flexDirection: 'row', gap: 10, marginTop: 18},
  half: {flex: 1, width: undefined},
  doneWrap: {alignItems: 'center', paddingTop: 14},
  doneIcon: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.dangerBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneTitle: {
    fontWeight: '800',
    fontSize: 20,
    color: colors.inkStrong,
    marginTop: 16,
  },
  doneBody: {
    fontWeight: '400',
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 5,
    lineHeight: 20,
    textAlign: 'center',
  },
  reasonCard: {
    alignSelf: 'stretch',
    backgroundColor: colors.fieldBg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: 14,
    marginTop: 18,
  },
  reasonLabel: {fontWeight: '400', fontSize: 12, color: colors.textMuted},
  reasonValue: {
    fontWeight: '700',
    fontSize: 13,
    color: colors.ink,
    marginTop: 2,
  },
  cta: {marginTop: 18},
});
