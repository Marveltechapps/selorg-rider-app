import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Screen} from '../../components/common/Screen';
import {AppText} from '../../components/common/AppText';
import {ScreenHeader} from '../../components/headers/ScreenHeader';
import {SlotCard} from '../../components/cards/SlotCard';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {bookedCount, isSlotBooked} from '../../store/selectors';
import {SLOTS} from '../../mock';
import {colors} from '../../theme';

export function ShiftsScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();

  return (
    <Screen background={colors.white} contentContainerStyle={styles.body}>
      <ScreenHeader title="My Shifts" onBack={() => nav.goBack()} />
      <AppText style={styles.sub}>
        Today · Tue, 13 Feb · {bookedCount(state)} slots booked
      </AppText>
      <View style={styles.list}>
        {SLOTS.map(sl => (
          <SlotCard
            key={sl.id}
            slot={sl}
            booked={isSlotBooked(state, sl.id)}
            onToggle={() => actions.toggleBooked(sl.id)}
          />
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24},
  sub: {fontWeight: '400', fontSize: 13, color: colors.textMuted, marginTop: 6},
  list: {gap: 12, marginTop: 18},
});
