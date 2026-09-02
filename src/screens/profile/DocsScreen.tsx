import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Screen} from '../../components/common/Screen';
import {AppText} from '../../components/common/AppText';
import {EmojiIcon} from '../../components/common/EmojiIcon';
import {ScreenHeader} from '../../components/headers/ScreenHeader';
import {Banner} from '../../components/feedback/Banner';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {DOC_LIST} from '../../mock';
import {colors, radius} from '../../theme';

export function DocsScreen() {
  const nav = useAppNavigation();
  return (
    <Screen background={colors.white} contentContainerStyle={styles.body}>
      <ScreenHeader title="Documents & KYC" onBack={() => nav.goBack()} />
      <Banner
        tone="success"
        icon="✓"
        text="KYC Verified — All documents approved"
        style={styles.banner}
      />
      <View style={styles.list}>
        {DOC_LIST.map(d => (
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
            <View style={styles.verified}>
              <AppText style={styles.verifiedText}>Verified</AppText>
            </View>
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24},
  banner: {marginTop: 16},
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
  verified: {
    backgroundColor: colors.primaryTint,
    borderRadius: 999,
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  verifiedText: {fontWeight: '700', fontSize: 11, color: colors.primary},
});
