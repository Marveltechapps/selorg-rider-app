import React, {useCallback, useState} from 'react';
import {ActivityIndicator, Pressable, StyleSheet, View} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {Screen} from '../../components/common/Screen';
import {AppText} from '../../components/common/AppText';
import {
  CheckIcon,
  IdCardIcon,
  CreditCardIcon,
  LicenceIcon,
  CarRegIcon,
  ShieldDocIcon,
  UserIcon,
} from '../../components/common/Icons';
import {ScreenHeader} from '../../components/headers/ScreenHeader';
import {Banner} from '../../components/feedback/Banner';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {profileApi} from '../../services/api';
import {DOC_LIST} from '../../mock';
import {colors, radius} from '../../theme';

const DOC_META = Object.fromEntries(DOC_LIST.map(d => [d.code, d]));

function DocIcon({code, size = 17}: {code: string; size?: number}) {
  const p = {size, color: colors.primaryText};
  switch (code) {
    case 'pan': return <CreditCardIcon {...p} />;
    case 'dl':  return <LicenceIcon {...p} />;
    case 'rc':  return <CarRegIcon {...p} />;
    case 'ins': return <ShieldDocIcon {...p} />;
    default:    return <IdCardIcon {...p} />;
  }
}

type Tone = 'success' | 'warn' | 'neutral';

function statusLabel(status: string): {text: string; tone: Tone} {
  const s = status.toLowerCase();
  if (s === 'approved' || s === 'verified' || s === 'overridden_approved') {
    return {text: 'Verified', tone: 'success'};
  }
  if (s === 'rejected' || s === 'overridden_rejected') {
    return {text: 'Rejected', tone: 'warn'};
  }
  return {text: 'Pending', tone: 'neutral'};
}

function SectionHeader({title}: {title: string}) {
  return (
    <AppText style={styles.sectionTitle}>{title}</AppText>
  );
}

function CheckRow({
  icon,
  label,
  sub,
  status,
}: {
  icon: React.ReactNode;
  label: string;
  sub: string;
  status: string;
}) {
  const st = statusLabel(status);
  return (
    <View style={styles.row}>
      <View style={styles.docIconTile}>{icon}</View>
      <View style={styles.text}>
        <AppText style={styles.label}>{label}</AppText>
        <AppText style={styles.sub}>{sub}</AppText>
      </View>
      <View
        style={[
          styles.badge,
          st.tone === 'success' && styles.badgeOk,
          st.tone === 'warn' && styles.badgeBad,
        ]}>
        <AppText
          style={[
            styles.badgeText,
            st.tone === 'success' && {color: colors.primaryText},
            st.tone === 'warn' && {color: colors.danger},
          ]}>
          {st.text}
        </AppText>
      </View>
    </View>
  );
}

export function DocsScreen() {
  const nav = useAppNavigation();
  const [loading, setLoading] = useState(true);
  const [kycStatus, setKycStatus] = useState<{
    documents: Array<{code: string; label: string; sub: string; status: string}>;
    faceVerificationStatus: string;
    vehicleCheckStatus: string;
  } | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const result = await profileApi.getKycStatus();
    if (result.ok && result.data) {
      const docs = Array.isArray(result.data.documents)
        ? result.data.documents.map(d => {
            const code = d.type.toLowerCase();
            const meta = DOC_META[code];
            return {
              code,
              label: meta?.label ?? d.type,
              sub: meta?.sub ?? d.fileName ?? '',
              status: d.status,
            };
          })
        : [];
      setKycStatus({
        documents: docs,
        faceVerificationStatus: result.data.faceVerificationStatus ?? 'pending',
        vehicleCheckStatus: result.data.vehicleCheckStatus ?? 'pending',
      });
    } else {
      setKycStatus(null);
      setError(result.error || 'Could not load documents');
    }
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const allVerified =
    kycStatus !== null &&
    statusLabel(kycStatus.faceVerificationStatus).tone === 'success' &&
    statusLabel(kycStatus.vehicleCheckStatus).tone === 'success' &&
    kycStatus.documents.length > 0 &&
    kycStatus.documents.every(d => statusLabel(d.status).tone === 'success');

  return (
    <Screen background={colors.white} contentContainerStyle={styles.body}>
      <ScreenHeader title="Documents & KYC" onBack={() => nav.goBack()} />

      {loading ? (
        <ActivityIndicator style={styles.loader} color={colors.primaryText} size="large" />
      ) : !kycStatus ? (
        <View style={styles.emptyWrap}>
          <AppText style={styles.emptyTitle}>{error || 'No documents on file'}</AppText>
          <AppText style={styles.emptySub}>
            {error
              ? 'Check your connection and try again.'
              : 'Upload documents during onboarding to get verified'}
          </AppText>
          {!!error && (
            <Pressable onPress={() => { void load(); }} style={styles.retryBtn}>
              <AppText style={styles.retryLabel}>Retry</AppText>
            </Pressable>
          )}
        </View>
      ) : (
        <>
          {allVerified && (
            <Banner
              tone="success"
              icon={<CheckIcon size={14} color={colors.primaryText} />}
              text="KYC Verified — All checks passed"
              style={styles.banner}
            />
          )}

          {/* ── Verification Checks ── */}
          <SectionHeader title="Verification" />
          <View style={styles.list}>
            <CheckRow
              icon={<UserIcon size={17} color={colors.primaryText} />}
              label="Face Verification"
              sub="Selfie identity check"
              status={kycStatus.faceVerificationStatus}
            />
            <CheckRow
              icon={<CarRegIcon size={17} color={colors.primaryText} />}
              label="Vehicle Check"
              sub="Registration & insurance review"
              status={kycStatus.vehicleCheckStatus}
            />
          </View>

          {/* ── KYC Documents ── */}
          {kycStatus.documents.length > 0 && (
            <>
              <SectionHeader title="KYC Documents" />
              <View style={styles.list}>
                {kycStatus.documents.map((d, i) => (
                  <CheckRow
                    key={`${d.code}-${i}`}
                    icon={<DocIcon code={d.code} size={17} />}
                    label={d.label}
                    sub={d.sub}
                    status={d.status}
                  />
                ))}
              </View>
            </>
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24},
  loader: {marginTop: 40},
  banner: {marginTop: 16},
  emptyWrap: {alignItems: 'center', paddingVertical: 48, gap: 6},
  emptyTitle: {fontWeight: '700', fontSize: 15, color: colors.ink},
  emptySub: {
    fontWeight: '400',
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
  },
  retryBtn: {
    marginTop: 16,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
    backgroundColor: colors.primaryTint08,
  },
  retryLabel: {fontWeight: '700', fontSize: 14, color: colors.primaryText},
  sectionTitle: {
    fontWeight: '700',
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 20,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  list: {gap: 10},
  docIconTile: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: colors.primaryTint08,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
  },
  text: {flex: 1},
  label: {fontWeight: '700', fontSize: 13, color: colors.ink},
  sub: {fontWeight: '400', fontSize: 11, color: colors.textMuted},
  badge: {
    backgroundColor: colors.fieldBg,
    borderRadius: 999,
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  badgeOk: {backgroundColor: colors.primaryTint},
  badgeBad: {backgroundColor: colors.dangerBg},
  badgeText: {fontWeight: '700', fontSize: 11, color: colors.textMuted},
});
