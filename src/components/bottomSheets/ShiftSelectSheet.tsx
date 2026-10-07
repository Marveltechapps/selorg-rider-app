import React, {useEffect, useState} from 'react';
import {ActivityIndicator, Pressable, StyleSheet, View} from 'react-native';
import {AppText} from '../common/AppText';
import {BottomSheet} from './BottomSheet';
import {SheetHeading} from './SheetHeading';
import {RadioDot} from '../inputs/RadioDot';
import {PrimaryButton} from '../buttons/PrimaryButton';
import {useRider} from '../../store/RiderContext';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {riderApi} from '../../services/api/riderApi';
import {colors, radius} from '../../theme';

/** My Shifts → "Select a shift to start" sheet. */
export function ShiftSelectSheet() {
  const {state, actions} = useRider();
  const nav = useAppNavigation();
  const [loading, setLoading] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!state.shiftSheetOpen) {
      return;
    }
    setError('');
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const shifts = await riderApi.getShifts();
        if (!cancelled) {
          actions.patch({shifts});
        }
      } catch {
        if (!cancelled) {
          setError('Could not load shifts');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [state.shiftSheetOpen, actions]);

  async function handleStart() {
    if (!state.pickedShiftId) {
      return;
    }
    if (state.accountStatus !== 'approved') {
      setError('You can start shifts once your application is approved.');
      return;
    }
    setStarting(true);
    setError('');
    try {
      const result = await riderApi.startShift(state.pickedShiftId);
      if (result.ok) {
        if (!state.isOnline) {
          await actions.goOnline();
        }
        actions.startShift();
      } else {
        setError(result.error || 'Could not start shift');
      }
    } catch {
      setError('Could not start shift');
    } finally {
      setStarting(false);
    }
  }

  return (
    <BottomSheet
      visible={state.shiftSheetOpen}
      onClose={actions.closeShiftSheet}>
      <SheetHeading
        title="Select a shift to start"
        subtitle="Pick the slot you're working now to go online"
      />
      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : state.shifts.length === 0 ? (
        <View style={styles.emptyWrap}>
          <AppText style={styles.emptyTitle}>No active shifts right now</AppText>
          <AppText style={styles.emptyHint}>
            Your booked shift may have ended, or you haven't booked a slot for
            this time. Book a slot to start working.
          </AppText>
          <Pressable
            onPress={() => {
              actions.closeShiftSheet();
              actions.setPrev('home');
              nav.navigate('Shifts');
            }}
            style={styles.bookBtn}>
            <AppText style={styles.bookBtnText}>Book a Slot →</AppText>
          </Pressable>
        </View>
      ) : (
        <View style={styles.list}>
          {state.shifts.map(sl => {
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
      )}
      {!!error && <AppText style={styles.error}>{error}</AppText>}
      <PrimaryButton
        label="Start Working"
        onPress={handleStart}
        disabled={!state.pickedShiftId || starting || loading}
        height={52}
        borderRadius={radius.lg}
        style={styles.cta}
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  list: {gap: 10, marginTop: 16},
  loadingWrap: {paddingVertical: 24, alignItems: 'center'},
  emptyWrap: {alignItems: 'center', marginTop: 20, gap: 10},
  emptyTitle: {
    fontWeight: '700',
    fontSize: 14,
    color: colors.ink,
    textAlign: 'center',
  },
  emptyHint: {
    fontWeight: '400',
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 19,
  },
  bookBtn: {
    marginTop: 4,
    paddingVertical: 12,
    paddingHorizontal: 28,
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
  },
  bookBtnText: {
    fontWeight: '700',
    fontSize: 14,
    color: colors.white,
  },
  error: {
    fontWeight: '600',
    fontSize: 12,
    color: colors.danger,
    marginTop: 12,
    textAlign: 'center',
  },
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
