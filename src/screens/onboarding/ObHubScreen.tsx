import React, {useCallback, useEffect, useState} from 'react';
import {ActivityIndicator, StyleSheet, View} from 'react-native';
import {ObStepLayout} from './ObStepLayout';
import {AppText} from '../../components/common/AppText';
import {Banner} from '../../components/feedback/Banner';
import {RadioRow} from '../../components/inputs/RadioRow';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {profileApi} from '../../services/api';
import {HUBS} from '../../mock';
import {environment} from '../../config/environment';
import {colors} from '../../theme';
import type {Hub} from '../../types';
import type {HubDto} from '../../types/api';

function mapApiHub(row: HubDto): Hub {
  const bays =
    row.dispatchBays != null ? `${row.dispatchBays} dispatch bays` : 'Darkstore hub';
  return {
    id: row.id,
    name: row.name,
    dist: row.distanceDisplay || '',
    addr: row.address || row.name,
    bays,
    latitude: row.coordinates?.latitude ?? row.coordinates?.lat ?? undefined,
    longitude: row.coordinates?.longitude ?? row.coordinates?.lng ?? undefined,
  };
}

export function ObHubScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [hubs, setHubs] = useState<Hub[]>(HUBS);

  const loadHubs = useCallback(async () => {
    setLoading(true);
    setError('');
    if (environment.useMockData) {
      setHubs(HUBS);
      setLoading(false);
      return;
    }
    const result = await profileApi.listHubs();
    if (result.ok && Array.isArray(result.data) && result.data.length > 0) {
      setHubs(result.data.map(mapApiHub));
    } else {
      // Keep mock list only as last-resort offline fallback; prefer live Adyar hub.
      setHubs(HUBS);
      if (!result.ok) {
        setError(result.error || 'Could not load hubs');
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadHubs();
  }, [loadHubs]);

  return (
    <ObStepLayout
      step={3}
      title="Choose your hub"
      subtitle="Pick the darkstore you'll ride from"
      onBack={() => nav.goBack()}
      footer={
        <PrimaryButton
          label={saving ? 'Saving…' : 'Continue'}
          onPress={async () => {
            if (!state.obHub || saving) {
              return;
            }
            setSaving(true);
            setError('');
            const result = await profileApi.updateProfile({hubId: state.obHub});
            setSaving(false);
            if (!result.ok) {
              setError(result.error || 'Could not save hub');
              return;
            }
            nav.navigate('ObKyc');
          }}
          disabled={!state.obHub || saving || loading}
        />
      }>
      <View>
        <Banner
          tone="info"
          icon="🏬"
          text="Select the same darkstore that packs your orders"
        />
        {loading && (
          <ActivityIndicator color={colors.primary} style={styles.loader} />
        )}
        {!!error && <AppText style={styles.empty}>{error}</AppText>}
        <View style={styles.list}>
          {hubs.map(h => (
            <RadioRow
              key={h.id}
              title={h.name}
              subtitle={`${h.addr}\n${h.bays}`}
              selected={state.obHub === h.id}
              onPress={() => actions.setObHub(h.id)}
            />
          ))}
        </View>
      </View>
    </ObStepLayout>
  );
}

const styles = StyleSheet.create({
  list: {gap: 10, marginTop: 12},
  empty: {color: colors.danger, marginTop: 8},
  loader: {marginTop: 16},
});
