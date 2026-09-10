import React, {useCallback, useState} from 'react';
import {ActivityIndicator, Pressable, StyleSheet, View} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {Screen} from '../../components/common/Screen';
import {AppText} from '../../components/common/AppText';
import {EmojiIcon} from '../../components/common/EmojiIcon';
import {ScreenHeader} from '../../components/headers/ScreenHeader';
import {ToggleSwitch} from '../../components/inputs/ToggleSwitch';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {configApi} from '../../services/api';
import {SETTINGS_ROWS} from '../../mock';
import {useAppConfig} from '../../hooks/useAppConfig';
import {normalizeLanguage} from '../../config/appConfig';
import {colors, radius} from '../../theme';

export function SettingsScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const cfg = useAppConfig();
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const result = await configApi.getPreferences();
    if (result.ok && result.data) {
      const p = result.data;
      actions.patch({
        toggles: {
          push: p.pushNotifications,
          location: p.locationSharing,
          sound: p.orderSoundAlerts,
        },
        language: normalizeLanguage(p.language || state.language),
      });
    }
    setLoading(false);
  }, [actions, state.language]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const onPress = (id: string) => {
    if (id === 'lang') {
      actions.openLang();
    } else if (id === 'privacy') {
      actions.setPrev('profile');
      nav.navigate('Privacy');
    } else if (id === 'terms') {
      actions.setPrev('profile');
      nav.navigate('Terms');
    } else if (id === 'push' || id === 'location' || id === 'sound') {
      void actions.toggleSetting(id);
    }
  };

  return (
    <Screen background={colors.white} contentContainerStyle={styles.body}>
      <ScreenHeader title="Settings" onBack={() => nav.goBack()} />
      {loading ? (
        <ActivityIndicator
          style={styles.loader}
          color={colors.primary}
          size="large"
        />
      ) : (
        <View style={styles.card}>
          {SETTINGS_ROWS.map((r, i) => {
            const isToggle = r.kind === 'toggle';
            const on = isToggle
              ? state.toggles[r.id as 'push' | 'location' | 'sound']
              : false;
            const value: string | undefined =
              r.id === 'lang'
                ? cfg.languages.find(l => l.id === state.language)?.native ||
                  state.language
                : r.id === 'version'
                ? cfg.appVersion
                : undefined;
            return (
              <Pressable
                key={r.id}
                onPress={() => onPress(r.id)}
                style={[
                  styles.row,
                  i < SETTINGS_ROWS.length - 1 && styles.rowBorder,
                ]}>
                <EmojiIcon
                  glyph={r.icon}
                  size={15}
                  tile={{size: 34, radius: 10, bg: colors.screen}}
                />
                <AppText style={styles.label}>{r.label}</AppText>
                {isToggle && (
                  <ToggleSwitch
                    value={on}
                    onToggle={() => void actions.toggleSetting(r.id as never)}
                  />
                )}
                {r.kind === 'value' && (
                  <AppText style={styles.value}>{value}</AppText>
                )}
                {r.kind === 'link' && <AppText style={styles.chev}>›</AppText>}
              </Pressable>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24},
  loader: {marginTop: 40},
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    overflow: 'hidden',
    marginTop: 18,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    paddingVertical: 15,
    paddingHorizontal: 16,
  },
  rowBorder: {borderBottomWidth: 1, borderBottomColor: colors.divider},
  label: {flex: 1, fontWeight: '600', fontSize: 14, color: colors.ink},
  value: {fontWeight: '600', fontSize: 13, color: colors.textFaint},
  chev: {fontWeight: '700', fontSize: 18, color: '#D1D5DB'},
});
