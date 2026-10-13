import React, {useCallback, useEffect, useRef, useState} from 'react';
import {ActivityIndicator, Pressable, StyleSheet, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {AppText} from '../../components/common/AppText';
import {BackArrowIcon, CheckIcon, HourglassIcon} from '../../components/common/Icons';
import {OutlineButton} from '../../components/buttons/OutlineButton';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {profileApi} from '../../services/api';
import {resetTo} from '../../navigation/navigationRef';
import {useRoute, type RouteProp} from '@react-navigation/native';
import type {RootStackParamList} from '../../types/navigation';
import {colors, radius} from '../../theme';

type ReviewPhase = 'under_review' | 'pending' | 'approved' | 'rejected';

const PHASE_LABEL: Record<ReviewPhase, string> = {
  under_review: '● Under review',
  pending: '● Pending',
  approved: '● Approved',
  rejected: '● Rejected',
};

const POLL_MS = 8000;

export function PendingScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const [checking, setChecking] = useState(false);
  const route = useRoute<RouteProp<RootStackParamList, 'Pending'>>();
  const [applicationId, setApplicationId] = useState(
    route.params?.applicationId || 'Assigning…',
  );
  const [hubName, setHubName] = useState('—');
  const [phase, setPhase] = useState<ReviewPhase>('pending');
  const finishedRef = useRef(false);

  const goBack = () => {
    void actions.logout();
  };

  const finishApproved = useCallback(() => {
    if (finishedRef.current) {
      return;
    }
    finishedRef.current = true;
    setPhase('approved');
    actions.approveAccount();
    nav.navigate('ObDone');
  }, [actions, nav]);

  const checkStatus = useCallback(async () => {
    if (finishedRef.current) {
      return;
    }
    setChecking(true);
    const result = await profileApi.getOnboardingState();
    if (finishedRef.current) {
      setChecking(false);
      return;
    }
    if (result.ok && result.data) {
      const d = result.data;
      if (d.applicationId) {setApplicationId(d.applicationId);}
      if (d.hub?.name) {setHubName(d.hub.name);}
      const st = (d.status || 'pending').toLowerCase();
      if (st === 'approved' || st === 'active') {
        setPhase('approved');
        finishApproved();
        setChecking(false);
        return;
      }
      if (st === 'not_started' || st === 'in_progress' || st === 'draft') {
        finishedRef.current = true;
        actions.patch({accountStatus: 'none'});
        resetTo('ObWelcome');
        setChecking(false);
        return;
      }
      if (st === 'rejected') {
        setPhase('rejected');
        finishedRef.current = true;
        nav.navigate('Rejected');
        setChecking(false);
        return;
      }
      if (st === 'under_review') {setPhase('under_review');}
      else {setPhase('pending');}
    }
    setChecking(false);
  }, [finishApproved, nav, actions]);

  useEffect(() => {
    let cancelled = false;
    finishedRef.current = false;

    void checkStatus();

    const poll = setInterval(() => {
      if (!cancelled && !finishedRef.current) {
        void checkStatus();
      }
    }, POLL_MS);

    return () => {
      cancelled = true;
      clearInterval(poll);
    };
  }, [checkStatus]);

  const statusLabel = PHASE_LABEL[phase];
  const statusColor =
    phase === 'approved' ? colors.primaryText : colors.warn;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <Pressable onPress={goBack} hitSlop={10} style={styles.backBtn}>
        <BackArrowIcon size={20} color={colors.textSecondary} />
      </Pressable>

      <View style={styles.body}>
        <View style={[styles.iconTile, phase === 'approved' && styles.iconTileApproved]}>
          {phase === 'approved'
            ? <CheckIcon size={36} color={colors.primaryText} />
            : <HourglassIcon size={36} color={colors.warn} />}
        </View>
        <AppText style={styles.title}>
          {phase === 'approved'
            ? 'Application approved!'
            : 'Application under review'}
        </AppText>
        <AppText style={styles.copy}>
          {phase === 'approved'
            ? `You're approved, ${state.obName || state.epName || 'there'}! Taking you to the app now.`
            : `Thanks for signing up, ${state.obName || state.epName || 'there'}. Our team is reviewing your documents. You'll be notified once your application is approved.`}
        </AppText>
        <View style={styles.card}>
          <Row label="Application ID" value={applicationId} />
          <Row label="Hub" value={hubName} />
          <Row label="Status" value={statusLabel} valueColor={statusColor} />
        </View>
        {phase !== 'approved' && (
          <AppText style={styles.autoHint}>
            This page checks for updates automatically every few seconds.
          </AppText>
        )}
      </View>

      <View style={styles.footer}>
        <OutlineButton
          label={checking ? 'Checking…' : 'Check application status'}
          onPress={() => {
            if (!checking && !finishedRef.current) {
              void checkStatus();
            }
          }}
        />
        {checking && (
          <ActivityIndicator color={colors.primaryText} style={styles.spinner} />
        )}
        {phase !== 'approved' && (
          <Pressable onPress={() => resetTo('Main')} hitSlop={8} style={styles.browseBtn}>
            <AppText style={styles.browseText}>Browse the app while you wait</AppText>
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
}

function Row({
  label,
  value,
  valueColor = colors.ink,
}: {
  label: string;
  value: string;
  valueColor?: string;
}) {
  return (
    <View style={styles.row}>
      <AppText style={styles.rowLabel}>{label}</AppText>
      <AppText style={[styles.rowValue, {color: valueColor}]}>{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: colors.white},
  backBtn: {alignSelf: 'flex-start', paddingHorizontal: 24, paddingVertical: 8},
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  iconTile: {
    width: 88,
    height: 88,
    borderRadius: 24,
    backgroundColor: colors.warnBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconTileApproved: {backgroundColor: colors.primaryTint08},
  title: {
    fontWeight: '800',
    fontSize: 22,
    color: colors.inkStrong,
    letterSpacing: -0.4,
    marginTop: 20,
    textAlign: 'center',
  },
  copy: {
    fontWeight: '400',
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 8,
    lineHeight: 21,
    textAlign: 'center',
  },
  card: {
    alignSelf: 'stretch',
    backgroundColor: colors.fieldBg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    padding: 16,
    marginTop: 22,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  rowLabel: {fontWeight: '400', fontSize: 13, color: colors.textMuted},
  rowValue: {fontWeight: '700', fontSize: 13},
  autoHint: {
    fontWeight: '600',
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 14,
    textAlign: 'center',
    lineHeight: 18,
  },
  footer: {paddingHorizontal: 24, paddingBottom: 12, gap: 10},
  spinner: {alignSelf: 'center'},
  browseBtn: {alignSelf: 'center', paddingVertical: 6},
  browseText: {fontWeight: '700', fontSize: 13, color: colors.primaryText},
});
