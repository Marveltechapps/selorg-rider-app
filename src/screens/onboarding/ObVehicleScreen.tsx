import React, {useState} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {ObStepLayout} from './ObStepLayout';
import {AppText} from '../../components/common/AppText';
import {LabeledInput} from '../../components/inputs/LabeledInput';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {
  MotorbikeIcon,
  ScooterIcon,
  AutoRickshawIcon,
  EvAutoIcon,
  BicycleIcon,
} from '../../components/common/Icons';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {profileApi} from '../../services/api';
import {vehicleRegistrationError} from '../../utils/validation';
import {colors} from '../../theme';

const VEHICLES = [
  {id: 'bike', label: 'Bike', hint: 'Single orders', Icon: MotorbikeIcon},
  {id: 'scooter', label: 'Scooty', hint: 'Single orders', Icon: ScooterIcon},
  {id: 'cycle', label: 'Cycle', hint: 'Single orders', Icon: BicycleIcon},
  {id: 'auto', label: 'Auto', hint: 'Bulk orders', Icon: AutoRickshawIcon},
  {id: 'ev_auto', label: 'EV Auto', hint: 'Bulk orders', Icon: EvAutoIcon},
];

export function ObVehicleScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const plateError = vehicleRegistrationError(state.obVehicleNo);
  const valid = !!(state.obVehicle && !plateError);

  const onContinue = async () => {
    if (!valid || saving || !state.obVehicle) {
      return;
    }
    setSaving(true);
    setError('');
    const result = await profileApi.updateProfile({
      vehicleType: state.obVehicle,
      vehicleRegistrationNumber: state.obVehicleNo.trim(),
    });
    setSaving(false);
    if (!result.ok) {
      setError(result.error || 'Could not save vehicle details');
      return;
    }
    nav.navigate('ObHub');
  };

  return (
    <ObStepLayout
      step={2}
      title="Your vehicle"
      subtitle="What will you deliver with?"
      onBack={() => nav.goBack()}
      footer={
        <PrimaryButton
          label={saving ? 'Saving…' : 'Continue'}
          onPress={() => void onContinue()}
          disabled={!valid || saving}
        />
      }>
      <View style={styles.grid}>
        {VEHICLES.map(v => {
          const sel = state.obVehicle === v.id;
          return (
            <Pressable
              key={v.id}
              onPress={() => actions.setObVehicle(v.id)}
              style={[
                styles.card,
                {
                  borderColor: sel ? colors.primaryText : colors.neutralTile,
                  backgroundColor: sel ? colors.primaryTint06 : colors.white,
                },
              ]}>
              <View style={styles.iconWrap}>
                <v.Icon size={36} color={sel ? colors.primaryText : colors.textFaint} />
              </View>
              <AppText style={[styles.label, sel && styles.labelSel]}>
                {v.label}
              </AppText>
              <AppText style={[styles.hint, sel && styles.hintSel]}>
                {v.hint}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.field}>
        <LabeledInput
          label="Vehicle registration number"
          value={state.obVehicleNo}
          onChangeText={actions.setObVehicleNo}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={16}
          placeholder="KA 01 AB 1234"
          style={styles.regInput}
        />
        {state.obVehicleNo.trim().length > 0 && !!plateError && (
          <AppText style={styles.fieldError}>{plateError}</AppText>
        )}
      </View>
      {!!error && <AppText style={styles.error}>{error}</AppText>}
    </ObStepLayout>
  );
}

const styles = StyleSheet.create({
  grid: {flexDirection: 'row', flexWrap: 'wrap', gap: 11},
  card: {
    width: '47.5%',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 20,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  iconWrap: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {fontWeight: '700', fontSize: 13, color: colors.ink},
  labelSel: {color: colors.primaryText},
  hint: {fontWeight: '500', fontSize: 11, color: colors.textMuted, textAlign: 'center'},
  hintSel: {color: colors.primaryText},
  field: {marginTop: 22},
  regInput: {fontWeight: '700', letterSpacing: 1},
  fieldError: {fontWeight: '600', fontSize: 12, color: colors.danger, marginTop: 8},
  error: {fontWeight: '600', fontSize: 13, color: colors.danger, marginTop: 12},
});
