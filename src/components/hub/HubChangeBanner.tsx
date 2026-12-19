import React, {useCallback, useRef, useState} from 'react';
import {ActivityIndicator, Pressable, StyleSheet, View} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {AppText} from '../common/AppText';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {hubChangeApi, type HubChangeStatus} from '../../services/api/hubChangeApi';
import {colors, radius} from '../../theme';

export function HubChangeBanner({onHubId}: {onHubId?: (hubId: string) => void}) {
  const nav = useAppNavigation();
  const [status, setStatus] = useState<HubChangeStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const seenHub = useRef<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      const run = async () => {
        const result = await hubChangeApi.get();
        if (cancelled || !result.ok || !result.data) return;
        setStatus(result.data);
        const hubId = result.data.current.id;
        if (hubId && hubId !== seenHub.current) {
          seenHub.current = hubId;
          onHubId?.(hubId);
        }
      };
      void run();
      const timer = setInterval(() => { void run(); }, 20000);
      return () => {
        cancelled = true;
        clearInterval(timer);
      };
    }, [onHubId]),
  );

  const notice = status?.notice;
  const request = status?.request?.status === 'pending' ? status.request : null;
  if (!notice && !request) return null;

  return (
    <View style={styles.wrap}>
      {notice ? (
        <View style={styles.changed}>
          <AppText style={styles.title}>Hub changed</AppText>
          <AppText style={styles.body}>
            {notice.fromHubName ? `${notice.fromHubName} → ` : ''}
            {notice.toHubName}. New orders come from this hub.
          </AppText>
          <Pressable
            disabled={busy}
            onPress={async () => {
              setBusy(true);
              const result = await hubChangeApi.acknowledge();
              setBusy(false);
              if (result.ok && result.data) {
                setStatus(result.data);
                if (result.data.current.id) onHubId?.(result.data.current.id);
              }
            }}
            style={styles.ack}>
            {busy ? <ActivityIndicator color={colors.primary} /> : <AppText style={styles.ackText}>Got it</AppText>}
          </Pressable>
        </View>
      ) : null}
      {request ? (
        <Pressable onPress={() => nav.navigate('HubChange')} style={styles.pending}>
          <AppText style={styles.title}>Hub change requested</AppText>
          <AppText style={styles.body}>
            Waiting for approval to move to {request.toHubName}.
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {gap: 10, marginBottom: 12},
  changed: {
    backgroundColor: colors.primaryTint,
    borderRadius: radius.lg,
    padding: 14,
    gap: 4,
  },
  pending: {
    backgroundColor: colors.warnBg,
    borderRadius: radius.lg,
    padding: 14,
    gap: 4,
  },
  title: {fontWeight: '800', fontSize: 14, color: colors.ink},
  body: {fontSize: 13, color: colors.textSecondary, fontWeight: '600'},
  ack: {alignSelf: 'flex-start', marginTop: 6, paddingVertical: 6},
  ackText: {fontWeight: '800', color: colors.primary, fontSize: 14},
});
