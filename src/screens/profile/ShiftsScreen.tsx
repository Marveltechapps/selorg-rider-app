import React, {useCallback, useState} from 'react';
import {ActivityIndicator, StyleSheet, View} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {Screen} from '../../components/common/Screen';
import {AppText} from '../../components/common/AppText';
import {ScreenHeader} from '../../components/headers/ScreenHeader';
import {SlotCard} from '../../components/cards/SlotCard';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {bookedCount, isSlotBooked} from '../../store/selectors';
import {riderApi} from '../../services/api';
import {colors} from '../../theme';

function assignmentShiftId(row: unknown): string {
  if (!row || typeof row !== 'object') {
    return '';
  }
  const r = row as {shiftId?: unknown; id?: unknown; _id?: unknown};
  if (typeof r.shiftId === 'string' && r.shiftId) {
    return r.shiftId;
  }
  if (r.shiftId && typeof r.shiftId === 'object') {
    const populated = r.shiftId as {_id?: unknown; id?: unknown};
    const id = populated.id || populated._id;
    return id ? String(id) : '';
  }
  if (r.id) {
    return String(r.id);
  }
  return r._id ? String(r._id) : '';
}

export function ShiftsScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [available, mine] = await Promise.all([
        riderApi.getShifts(),
        riderApi.getMyShifts(),
      ]);
      let shifts = available;
      if (available.length > 0 && mine.ok && mine.data) {
        const rows = Array.isArray(mine.data)
          ? mine.data
          : Array.isArray((mine.data as {shifts?: unknown[]}).shifts)
            ? (mine.data as {shifts: unknown[]}).shifts
            : [];
        const bookedIds = new Set(
          rows.map(assignmentShiftId).filter(Boolean),
        );
        if (bookedIds.size > 0) {
          shifts = available.map(s =>
            bookedIds.has(s.id) ? {...s, booked: true} : s,
          );
        }
      }
      actions.patch({shifts});
    } catch {
      actions.patch({shifts: []});
      setError('Could not load shifts. Pull back and try again.');
    } finally {
      setLoading(false);
    }
  }, [actions]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const onToggle = useCallback(
    async (id: string) => {
      if (!id || busyId) {
        return;
      }
      setBusyId(id);
      setError('');
      try {
        const result = await actions.toggleBooked(id);
        if (!result.ok) {
          setError(result.error || 'Could not update shift booking');
        }
      } catch {
        setError('Could not update shift booking');
      } finally {
        setBusyId(null);
      }
    },
    [actions, busyId],
  );

  const slots = state.shifts;

  return (
    <Screen background={colors.white} contentContainerStyle={styles.body}>
      <ScreenHeader title="My Shifts" onBack={() => nav.goBack()} />
      <AppText style={styles.sub}>
        Available slots · {bookedCount(state)} booked
      </AppText>
      <PrimaryButton
        label={state.activeShiftId ? 'Shift in progress' : 'Start a booked shift'}
        onPress={actions.openShiftSheet}
        disabled={!!state.activeShiftId}
        height={44}
        style={styles.startBtn}
      />
      {!!error && <AppText style={styles.error}>{error}</AppText>}
      {loading ? (
        <ActivityIndicator
          style={styles.loader}
          size="large"
          color={colors.primary}
        />
      ) : slots.length === 0 ? (
        <AppText style={styles.empty}>No shifts available right now</AppText>
      ) : (
        <View style={styles.list}>
          {slots.map(sl => (
            <SlotCard
              key={sl.id}
              slot={sl}
              booked={isSlotBooked(state, sl.id)}
              busy={busyId === sl.id}
              onToggle={() => {
                void onToggle(sl.id);
              }}
            />
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24},
  sub: {fontWeight: '400', fontSize: 13, color: colors.textMuted, marginTop: 6},
  error: {
    fontWeight: '600',
    fontSize: 12,
    color: colors.danger,
    marginTop: 10,
  },
  loader: {marginTop: 40},
  empty: {
    fontWeight: '500',
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 24,
    textAlign: 'center',
  },
  list: {gap: 12, marginTop: 18},
  startBtn: {marginTop: 14},
});
