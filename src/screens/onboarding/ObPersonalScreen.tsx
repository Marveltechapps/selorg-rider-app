import React from 'react';
import {StyleSheet, View} from 'react-native';
import {ObStepLayout} from './ObStepLayout';
import {AppText} from '../../components/common/AppText';
import {LabeledInput} from '../../components/inputs/LabeledInput';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {phoneMasked} from '../../store/selectors';
import {colors} from '../../theme';

export function ObPersonalScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const valid = !!(state.obName.trim() && state.obEmail.trim());

  return (
    <ObStepLayout
      step={1}
      title="Personal details"
      subtitle="Tell us who you are"
      onBack={() => nav.goBack()}
      footer={
        <PrimaryButton
          label="Continue"
          onPress={() => nav.navigate('ObVehicle')}
          disabled={!valid}
        />
      }>
      <View style={styles.fields}>
        <LabeledInput
          label="Full name"
          value={state.obName}
          onChangeText={actions.setObName}
          placeholder="e.g. Arjun Mehta"
        />
        <LabeledInput
          label="Email address"
          value={state.obEmail}
          onChangeText={actions.setObEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          placeholder="you@example.com"
        />
        <View>
          <AppText style={styles.label}>Mobile number</AppText>
          <View style={styles.readonly}>
            <AppText style={styles.readonlyText}>
              +91 {phoneMasked(state)}
            </AppText>
            <AppText style={styles.verified}>✓ Verified</AppText>
          </View>
        </View>
      </View>
    </ObStepLayout>
  );
}

const styles = StyleSheet.create({
  fields: {gap: 18},
  label: {
    fontWeight: '700',
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  readonly: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    backgroundColor: colors.fieldBg2,
  },
  readonlyText: {fontWeight: '700', fontSize: 15, color: colors.textFaint},
  verified: {
    marginLeft: 'auto',
    fontWeight: '700',
    fontSize: 11,
    color: colors.primary,
  },
});
