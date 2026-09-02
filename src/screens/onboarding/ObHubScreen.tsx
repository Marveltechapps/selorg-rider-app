import React from 'react';
import {StyleSheet, View} from 'react-native';
import {ObStepLayout} from './ObStepLayout';
import {AppText} from '../../components/common/AppText';
import {Banner} from '../../components/feedback/Banner';
import {RadioRow} from '../../components/inputs/RadioRow';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {HUBS} from '../../mock';
import {colors} from '../../theme';

export function ObHubScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const ready = state.locStage === 'ready';

  return (
    <ObStepLayout
      step={3}
      title="Choose your hub"
      subtitle="Pick the darkstore you'll ride from"
      onBack={() => nav.goBack()}
      footer={
        ready ? (
          <PrimaryButton
            label="Continue"
            onPress={() => nav.navigate('ObKyc')}
            disabled={!state.obHub}
          />
        ) : (
          <PrimaryButton
            label={
              state.locStage === 'locating'
                ? 'Getting your location…'
                : 'Enable location'
            }
            onPress={actions.enableLocation}
            disabled={state.locStage === 'locating'}
          />
        )
      }>
      {!ready ? (
        <View style={styles.locEmpty}>
          <View style={styles.pinTile}>
            <AppText style={styles.pinEmoji}>📍</AppText>
          </View>
          <AppText style={styles.locTitle}>Enable location</AppText>
          <AppText style={styles.locCopy}>
            We use your location to show darkstores near you and sort them by
            distance.
          </AppText>
        </View>
      ) : (
        <View>
          <Banner
            tone="info"
            icon="📍"
            text="Location on · showing hubs near Koramangala"
          />
          <View style={styles.list}>
            {HUBS.map(h => (
              <RadioRow
                key={h.id}
                title={h.name}
                subtitle={`${h.addr}\n${h.bays}`}
                selected={state.obHub === h.id}
                onPress={() => actions.setObHub(h.id)}
                radioLeft
                trailing={<AppText style={styles.dist}>{h.dist}</AppText>}
              />
            ))}
          </View>
        </View>
      )}
    </ObStepLayout>
  );
}

const styles = StyleSheet.create({
  locEmpty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 20,
  },
  pinTile: {
    width: 76,
    height: 76,
    borderRadius: 22,
    backgroundColor: colors.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinEmoji: {fontSize: 32},
  locTitle: {fontWeight: '700', fontSize: 16, color: colors.ink, marginTop: 10},
  locCopy: {
    fontWeight: '400',
    fontSize: 13,
    color: colors.textMuted,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 260,
  },
  list: {gap: 11, marginTop: 14},
  dist: {fontWeight: '700', fontSize: 12, color: colors.primary},
});
