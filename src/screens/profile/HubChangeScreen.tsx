import React, {useCallback, useState} from 'react';
import {ActivityIndicator, Pressable, StyleSheet, TextInput, View} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {Screen} from '../../components/common/Screen';
import {AppText} from '../../components/common/AppText';
import {ScreenHeader} from '../../components/headers/ScreenHeader';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {hubChangeApi, type HubChangeStatus} from '../../services/api/hubChangeApi';
import {profileApi} from '../../services/api';
import {colors, radius} from '../../theme';

interface HubOption {
  id: string;
  name: string;
  address: string;
}

export function HubChangeScreen() {
  const nav = useAppNavigation();
  const [status, setStatus] = useState<HubChangeStatus | null>(null);
  const [hubs, setHubs] = useState<HubOption[]>([]);
  const [hubId, setHubId] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const [mine, list] = await Promise.all([hubChangeApi.get(), profileApi.listHubs()]);
    if (mine.ok && mine.data) {
      setStatus(mine.data);
      if (mine.data.request?.status === 'pending') setHubId(mine.data.request.toHubKey);
    }
    if (list.ok && Array.isArray(list.data)) {
      setHubs(list.data.flatMap(hub => {
        const id = hub.id || hub._id || hub.code || '';
        if (!id) return [];
        const address = typeof hub.address === 'string' ? hub.address : '';
        return [{id, name: hub.name || id, address}];
      }));
    }
    setLoading(false);
  }, []);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const pending = status?.request?.status === 'pending' ? status.request : null;
  const rejected = status?.request?.status === 'rejected' ? status.request : null;

  async function submit() {
    setError('');
    setSent('');
    if (!hubId) {
      setError('Choose a hub.');
      return;
    }
    if (reason.trim().length < 5) {
      setError('Tell us why you want to move, in at least 5 characters.');
      return;
    }
    setBusy(true);
    const result = await hubChangeApi.requestChange(hubId, reason.trim());
    setBusy(false);
    if (!result.ok || !result.data) {
      setError(result.error || "Couldn't send the request.");
      return;
    }
    setStatus(result.data);
    setSent('Request sent. Your hub stays the same until it is approved.');
    setReason('');
  }

  return (
    <Screen background={colors.white} contentContainerStyle={styles.body}>
      <ScreenHeader title="Change hub" onBack={() => nav.goBack()} />
      {loading ? <ActivityIndicator style={styles.loader} color={colors.primary} /> : (
        <View style={styles.stack}>
          <AppText style={styles.current}>
            Current hub: {status?.current.name || 'Not assigned'}
          </AppText>
          {status?.notice ? (
            <View style={styles.changed}>
              <AppText style={styles.cardTitle}>Hub changed</AppText>
              <AppText style={styles.cardBody}>
                {status.notice.fromHubName ? `${status.notice.fromHubName} → ` : ''}
                {status.notice.toHubName}
              </AppText>
            </View>
          ) : null}
          {pending ? (
            <View style={styles.pending}>
              <AppText style={styles.cardTitle}>Waiting for approval</AppText>
              <AppText style={styles.cardBody}>
                Move to {pending.toHubName}. {pending.reason}
              </AppText>
            </View>
          ) : null}
          {rejected ? (
            <View style={styles.rejected}>
              <AppText style={styles.cardTitle}>Last request was declined</AppText>
              <AppText style={styles.cardBody}>
                {rejected.toHubName}{rejected.decisionNote ? ` · ${rejected.decisionNote}` : ''}
              </AppText>
            </View>
          ) : null}
          {!status?.locked ? (
            <AppText style={styles.cardBody}>
              You can still choose your hub during signup. After approval, request a move here.
            </AppText>
          ) : pending ? null : (
            <>
              <AppText style={styles.label}>New hub</AppText>
              {hubs.filter(hub => hub.id !== status?.current.id).map(hub => (
                <Pressable
                  key={hub.id}
                  onPress={() => setHubId(hub.id)}
                  style={[styles.hub, hubId === hub.id && styles.hubOn]}>
                  <AppText style={styles.hubName}>{hub.name}</AppText>
                  {hub.address ? <AppText style={styles.hubAddress}>{hub.address}</AppText> : null}
                </Pressable>
              ))}
              <AppText style={styles.label}>Why do you want to move?</AppText>
              <TextInput
                value={reason}
                onChangeText={setReason}
                placeholder="Closer to home, shift timing…"
                placeholderTextColor={colors.textFaint}
                multiline
                maxLength={300}
                style={styles.input}
              />
              {error ? <AppText style={styles.error}>{error}</AppText> : null}
              {sent ? <AppText style={styles.sent}>{sent}</AppText> : null}
              <Pressable onPress={() => { void submit(); }} disabled={busy} style={styles.button}>
                {busy ? <ActivityIndicator color="#fff" /> : <AppText style={styles.buttonText}>Request hub change</AppText>}
              </Pressable>
            </>
          )}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {paddingHorizontal: 20, paddingTop: 8, paddingBottom: 28},
  loader: {marginTop: 40},
  stack: {marginTop: 16, gap: 10},
  current: {fontWeight: '800', fontSize: 15, color: colors.ink},
  label: {marginTop: 8, fontWeight: '700', fontSize: 13, color: colors.textSecondary},
  hub: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: 12,
  },
  hubOn: {borderColor: colors.primary, backgroundColor: colors.primaryTint},
  hubName: {fontWeight: '800', fontSize: 14, color: colors.ink},
  hubAddress: {marginTop: 2, fontSize: 12, color: colors.textFaint},
  input: {
    minHeight: 88,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: 12,
    textAlignVertical: 'top',
    color: colors.ink,
    fontSize: 14,
  },
  button: {
    marginTop: 6,
    backgroundColor: colors.primaryFill,
    borderRadius: radius.lg,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {color: colors.onPrimaryFill, fontWeight: '800', fontSize: 15},
  error: {color: colors.danger, fontWeight: '700'},
  sent: {color: colors.primary, fontWeight: '700'},
  changed: {backgroundColor: colors.primaryTint, borderRadius: radius.lg, padding: 12, gap: 4},
  pending: {backgroundColor: colors.warnBg, borderRadius: radius.lg, padding: 12, gap: 4},
  rejected: {backgroundColor: colors.dangerBg, borderRadius: radius.lg, padding: 12, gap: 4},
  cardTitle: {fontWeight: '800', fontSize: 14, color: colors.ink},
  cardBody: {fontSize: 13, color: colors.textSecondary, fontWeight: '600'},
});
