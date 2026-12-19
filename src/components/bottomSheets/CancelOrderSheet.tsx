import React, {useEffect, useRef, useState} from 'react';
import {ActivityIndicator, DeviceEventEmitter, StyleSheet, TextInput, View} from 'react-native';
import {AppText} from '../common/AppText';
import {PopIn} from '../feedback/PopIn';
import {CrossIcon, WarningIcon} from '../common/Icons';
import {BottomSheet} from './BottomSheet';
import {SheetHeading} from './SheetHeading';
import {RadioRow} from '../inputs/RadioRow';
import {PrimaryButton} from '../buttons/PrimaryButton';
import {OutlineButton} from '../buttons/OutlineButton';
import {useRider} from '../../store/RiderContext';
import {activeOrder} from '../../store/selectors';
import {CANCEL_REASONS} from '../../mock';
import {configApi} from '../../services/api/configApi';
import {orderApi} from '../../services/api/orderApi';
import {navigate} from '../../navigation/navigationRef';
import type {CancelReasonId} from '../../types';
import {colors, radius, FONT_FAMILY} from '../../theme';

const CANCEL_LABELS: Record<string, string> = {
  unreachable: 'Customer not reachable',
  refused: 'Customer refused delivery',
  address: 'Wrong or incomplete address',
  asked: 'Customer asked to cancel',
  vehicle: 'Vehicle breakdown / safety issue',
  other: 'Other reason',
};

type ReasonRow = {id: CancelReasonId; label: string; sub: string};

/** Nav → "Cancel order" sheet (reason form + cancelled state). */
export function CancelOrderSheet() {
  const {state, actions} = useRider();
  const open = state.cancelStage === 'form' || state.cancelStage === 'done';
  const a = activeOrder(state);
  const num = a?.num ?? '—';
  const valid =
    !!state.cancelReason &&
    (state.cancelReason !== 'other' || state.cancelNote.trim().length > 0);
  const [reasons, setReasons] = useState<ReasonRow[]>(
    CANCEL_REASONS as ReasonRow[],
  );
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');
  const inFlight = useRef(false);
  const labelRef = useRef(num);
  if (a?.num) {
    labelRef.current = a.num;
  }

  useEffect(() => {
    if (state.cancelStage !== 'form') {
      return;
    }
    let cancelled = false;
    (async () => {
      const result = await configApi.getCancelReasons('standard');
      if (cancelled || !result.ok || !result.data?.reasons?.length) {
        return;
      }
      setReasons(
        result.data.reasons.map(r => ({
          id: r.id as CancelReasonId,
          label: r.label,
          sub: r.subtitle ?? '',
        })),
      );
    })();
    return () => {
      cancelled = true;
    };
  }, [state.cancelStage]);

  const reasonLabel =
    state.cancelReason === 'other'
      ? state.cancelNote || 'Other reason'
      : CANCEL_LABELS[state.cancelReason || ''] ||
        reasons.find(r => r.id === state.cancelReason)?.label ||
        '—';

  async function handleConfirm() {
    if (inFlight.current || !state.activeId || !state.cancelReason || !valid) {
      return;
    }
    const orderId = state.activeId;
    inFlight.current = true;
    setCancelling(true);
    setCancelError('');
    try {
      const result = await orderApi.cancel(
        orderId,
        state.cancelReason,
        state.cancelNote || undefined,
      );
      if (result.ok || result.appCode === 'ORDER_CANCELLED') {
        actions.confirmCancel();
        actions.patch({
          orders: state.orders.filter(o => o.id !== orderId),
        });
        DeviceEventEmitter.emit('rider:orders_refresh');
      } else if (result.appCode === 'IDEMPOTENCY_IN_PROGRESS') {
        setCancelError('Cancellation is already in progress.');
      } else {
        setCancelError(result.error || 'Could not cancel order');
      }
    } catch {
      setCancelError('Could not cancel order');
    } finally {
      inFlight.current = false;
      setCancelling(false);
    }
  }

  return (
    <BottomSheet visible={open} onClose={actions.closeCancel} scroll>
      {state.cancelStage === 'form' && (
        <>
          <SheetHeading
            title={`Cancel order ${num}?`}
            subtitle="Choose a reason below."
          />
          <View style={styles.warnBanner}>
            <WarningIcon size={14} color={colors.warn} />
            <AppText style={styles.warnText}>
              Cancelling reduces your acceptance rate and may disqualify you from daily bonuses.
            </AppText>
          </View>
          <View style={styles.list}>
            {reasons.map(r => (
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
          {!!cancelError && (
            <AppText style={styles.cancelError}>{cancelError}</AppText>
          )}
          <View style={styles.actionRow}>
            <OutlineButton
              label="Keep order"
              tone="neutral"
              onPress={actions.closeCancel}
              style={styles.half}
            />
            {cancelling ? (
              <View style={[styles.half, styles.loadingHalf]}>
                <ActivityIndicator color={colors.danger} />
              </View>
            ) : (
              <PrimaryButton
                label="Cancel order"
                onPress={handleConfirm}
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
            )}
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
            {labelRef.current} is cancelled. The customer has been notified and this order will not be offered to another rider.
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
  warnBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#FEF3C7',
    borderRadius: 10,
    padding: 12,
    marginTop: 14,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  warnText: {flex: 1, fontWeight: '500', fontSize: 12, color: '#92400E', lineHeight: 18},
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
  cancelError: {
    fontWeight: '600',
    fontSize: 12,
    color: colors.danger,
    marginTop: 10,
    textAlign: 'center',
  },
  actionRow: {flexDirection: 'row', gap: 10, marginTop: 18},
  half: {flex: 1, width: undefined},
  loadingHalf: {alignItems: 'center', justifyContent: 'center', height: 52},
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
