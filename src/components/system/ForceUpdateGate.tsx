import React from 'react';
import {brandConfig} from '../../brands';
import {Linking, Modal, Platform, StyleSheet, View} from 'react-native';
import {AppText} from '../common/AppText';
import {PrimaryButton} from '../buttons/PrimaryButton';
import {useAppConfig} from '../../hooks/useAppConfig';
import {colors, radius} from '../../theme';

const PLAY_STORE_URL = 'market://details?id=com.selorgriderapp';

/** -1 / 0 / 1 for dotted numeric versions ("1.2.10" > "1.2.9"). */
export function compareVersions(a: string, b: string): number {
  const pa = a.replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
  const pb = b.replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) {
      return d > 0 ? 1 : -1;
    }
  }
  return 0;
}

/** Blocks the app when remote config forces an update or this build is below the minimum. */
export function ForceUpdateGate() {
  const cfg = useAppConfig();
  const blocked =
    cfg.forceUpdate || compareVersions(cfg.appVersion, cfg.minSupportedVersion) < 0;
  if (!blocked) {
    return null;
  }

  const openStore = () => {
    const url = cfg.updateUrl || (Platform.OS === 'android' ? PLAY_STORE_URL : null);
    if (url) {
      void Linking.openURL(url).catch(() => {});
    }
  };

  return (
    <Modal visible transparent={false} animationType="fade" onRequestClose={() => {}}>
      <View style={styles.wrap}>
        <AppText style={styles.title}>Update required</AppText>
        <AppText style={styles.body}>
          A newer version of {brandConfig.appName} ({cfg.latestVersion}) is required to keep
          taking orders. Please update to continue.
        </AppText>
        <View style={styles.versionCard}>
          <AppText style={styles.versionText}>Installed: {cfg.appVersion}</AppText>
          <AppText style={styles.versionText}>Minimum: {cfg.minSupportedVersion}</AppText>
        </View>
        <PrimaryButton label="Update now" onPress={openStore} style={styles.btn} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    backgroundColor: colors.white,
  },
  title: {fontWeight: '800', fontSize: 22, color: colors.ink, textAlign: 'center'},
  body: {
    fontWeight: '400',
    fontSize: 14,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 21,
    marginTop: 10,
  },
  versionCard: {
    alignSelf: 'stretch',
    marginTop: 20,
    padding: 14,
    borderRadius: radius.lg,
    backgroundColor: colors.fieldBg,
    gap: 4,
  },
  versionText: {fontWeight: '600', fontSize: 12, color: colors.textSecondary},
  btn: {alignSelf: 'stretch', marginTop: 24},
});
