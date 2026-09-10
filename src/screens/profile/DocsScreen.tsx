import React, {useCallback, useMemo, useState} from 'react';
import {ActivityIndicator, StyleSheet, View} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {Screen} from '../../components/common/Screen';
import {AppText} from '../../components/common/AppText';
import {EmojiIcon} from '../../components/common/EmojiIcon';
import {ScreenHeader} from '../../components/headers/ScreenHeader';
import {Banner} from '../../components/feedback/Banner';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {profileApi} from '../../services/api';
import {DOC_LIST} from '../../mock';
import {colors, radius} from '../../theme';

const DOC_META = Object.fromEntries(DOC_LIST.map(d => [d.code, d]));

function statusLabel(status: string): {
  text: string;
  tone: 'success' | 'warn' | 'neutral';
} {
  const s = status.toLowerCase();
  if (s === 'approved' || s === 'verified') {
    return {text: 'Verified', tone: 'success'};
  }
  if (s === 'rejected') {
    return {text: 'Rejected', tone: 'warn'};
  }
  if (s === 'pending' || s === 'under_review') {
    return {text: 'Pending', tone: 'neutral'};
  }
  return {text: status, tone: 'neutral'};
}

export function DocsScreen() {
  const nav = useAppNavigation();
  const [loading, setLoading] = useState(true);
  const [docs, setDocs] = useState<
    Array<{
      code: string;
      label: string;
      icon: string;
      sub: string;
      status: string;
    }>
  >([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const result = await profileApi.listDocuments();
    if (result.ok && Array.isArray(result.data) && result.data.length > 0) {
      setDocs(
        result.data.map(d => {
          const code = d.type.toLowerCase();
          const meta = DOC_META[code];
          return {
            code,
            label: meta?.label ?? d.type,
            icon: meta?.icon ?? '📄',
            sub: meta?.sub ?? d.fileName ?? '',
            status: d.status,
          };
        }),
      );
    } else {
      setDocs([]);
      if (!result.ok) {
        setError(result.error || 'Could not load documents');
      }
    }
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const allVerified = useMemo(
    () =>
      docs.length > 0 &&
      docs.every(d => {
        const s = d.status.toLowerCase();
        return s === 'approved' || s === 'verified';
      }),
    [docs],
  );

  return (
    <Screen background={colors.white} contentContainerStyle={styles.body}>
      <ScreenHeader title="Documents & KYC" onBack={() => nav.goBack()} />

      {loading ? (
        <ActivityIndicator
          style={styles.loader}
          color={colors.primary}
          size="large"
        />
      ) : docs.length === 0 ? (
        <View style={styles.emptyWrap}>
          <AppText style={styles.emptyTitle}>
            {error || 'No documents on file'}
          </AppText>
          <AppText style={styles.emptySub}>
            {error
              ? 'Pull back and open this screen again to retry.'
              : 'Upload documents during onboarding to get verified'}
          </AppText>
        </View>
      ) : (
        <>
          {allVerified && (
            <Banner
              tone="success"
              icon="✓"
              text="KYC Verified — All documents approved"
              style={styles.banner}
            />
          )}
          <View style={styles.list}>
            {docs.map(d => {
              const st = statusLabel(d.status);
              return (
                <View key={d.code} style={styles.row}>
                  <EmojiIcon
                    glyph={d.icon}
                    size={17}
                    tile={{size: 38, radius: 11, bg: colors.primaryTint08}}
                  />
                  <View style={styles.text}>
                    <AppText style={styles.label}>{d.label}</AppText>
                    <AppText style={styles.sub}>{d.sub}</AppText>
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
                        st.tone === 'success' && {color: colors.primary},
                        st.tone === 'warn' && {color: colors.danger},
                      ]}>
                      {st.text}
                    </AppText>
                  </View>
                </View>
              );
            })}
          </View>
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
  list: {gap: 10, marginTop: 16},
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
