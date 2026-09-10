import React, {useState} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {ObStepLayout} from './ObStepLayout';
import {AppText} from '../../components/common/AppText';
import {LabeledInput} from '../../components/inputs/LabeledInput';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {profileApi} from '../../services/api';
import {VEHICLES} from '../../mock';
import {colors} from '../../theme';

export function ObVehicleScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const valid = !!(state.obVehicle && state.obVehicleNo.trim().length >= 4);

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
                  borderColor: sel ? colors.primary : colors.neutralTile,
                  backgroundColor: sel ? colors.primaryTint06 : colors.white,
                },
              ]}>
              <AppText style={styles.icon}>{v.icon}</AppText>
              <AppText style={styles.label}>{v.label}</AppText>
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
          placeholder="KA 01 AB 1234"
          style={styles.regInput}
        />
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
    gap: 8,
    paddingVertical: 18,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  icon: {fontSize: 30},
  label: {fontWeight: '700', fontSize: 13, color: colors.ink},
  field: {marginTop: 22},
  regInput: {fontWeight: '700', letterSpacing: 1},
  error: {fontWeight: '600', fontSize: 13, color: colors.danger, marginTop: 12},
});
