import React, {useCallback, useEffect, useState} from 'react';
import {ActivityIndicator, StyleSheet, View} from 'react-native';
import {ObStepLayout} from './ObStepLayout';
import {AppText} from '../../components/common/AppText';
import {Banner} from '../../components/feedback/Banner';
import {InfoIcon} from '../../components/common/Icons';
import {RadioRow} from '../../components/inputs/RadioRow';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {profileApi} from '../../services/api';
import {environment} from '../../config/environment';
import {HUBS} from '../../mock';
import {
  getCurrentPosition,
  requestLocationPermission,
} from '../../services/location/locationTracker';
import {colors} from '../../theme';
import type {Hub} from '../../types';
import type {HubDto} from '../../types/api';

function mapApiHub(row: HubDto): Hub {
  const id = row._id || row.id || '';

  // address can be a plain string or an object {line1, city, state, pincode}
  let addr = row.name;
  if (typeof row.address === 'string' && row.address) {
    addr = row.address;
  } else if (row.address && typeof row.address === 'object') {
    const a = row.address;
    const parts = [a.line1, a.city, a.state].filter(Boolean);
    addr = parts.length > 0 ? parts.join(', ') : row.name;
  }

  // GeoJSON coordinates are [longitude, latitude]
  let latitude: number | undefined;
  let longitude: number | undefined;
  if (row.location?.coordinates) {
    longitude = row.location.coordinates[0];
    latitude = row.location.coordinates[1];
  } else if (row.coordinates) {
    latitude = row.coordinates.latitude ?? row.coordinates.lat ?? undefined;
    longitude = row.coordinates.longitude ?? row.coordinates.lng ?? undefined;
  }

  const bays =
    row.dispatchBays != null ? `${row.dispatchBays} dispatch bays` : 'Darkstore hub';

  return {id, name: row.name, dist: row.distanceDisplay || '', addr, bays, latitude, longitude};
}

/** Rider position for nearest-first hub sorting; null when denied or no fix. */
async function readCoordsQuietly(): Promise<{lat: number; lng: number} | null> {
  try {
    if (!(await requestLocationPermission())) {
      return null;
    }
    const p = await getCurrentPosition();
    return {lat: p.latitude, lng: p.longitude};
  } catch {
    return null;
  }
}

export function ObHubScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [hubs, setHubs] = useState<Hub[]>([]);

  const loadHubs = useCallback(async () => {
    setLoading(true);
    setError('');
    if (environment.useMockData) {
      setHubs(HUBS);
      setLoading(false);
      return;
    }
    const coords = await readCoordsQuietly();
    let result = await profileApi.listHubs(coords ?? undefined);
    if (coords && result.ok && (!Array.isArray(result.data) || result.data.length === 0)) {
      result = await profileApi.listHubs();
    }
    if (result.ok && Array.isArray(result.data) && result.data.length > 0) {
      const mapped = result.data.map(mapApiHub).filter(h => !!h.id);
      if (mapped.length > 0) {
        setHubs(mapped);
      } else {
        setHubs([]);
        setError('No hubs available');
      }
    } else {
      setHubs([]);
      setError(result.ok ? 'No hubs available' : result.error || 'Could not load hubs');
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
          icon={<InfoIcon size={15} color={colors.primaryText} />}
          text="Select the same darkstore that packs your orders"
        />
        {loading && (
          <ActivityIndicator color={colors.primaryText} style={styles.loader} />
        )}
        {!!error && <AppText style={styles.empty}>{error}</AppText>}
        <View style={styles.list}>
          {hubs.map(h => (
            <RadioRow
              key={h.id}
              title={h.name}
              subtitle={`${h.addr}\n${h.bays}`}
              selected={state.obHub === h.id}
              onPress={() => actions.setObHub(h.id, h.name)}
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
