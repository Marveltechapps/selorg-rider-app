import React from 'react';
import {StyleSheet, View} from 'react-native';
import {BottomSheet} from './BottomSheet';
import {SheetHeading} from './SheetHeading';
import {RadioRow} from '../inputs/RadioRow';
import {useRider} from '../../store/RiderContext';
import {useAppConfig} from '../../hooks/useAppConfig';
import {useT} from '../../i18n';

/** Settings → "Choose language" sheet. Languages come from GET /picker/config. */
export function LanguageSheet() {
  const {state, actions} = useRider();
  const cfg = useAppConfig();
  const t = useT();
  const languages = cfg.languages;

  return (
    <BottomSheet visible={state.langOpen} onClose={actions.closeLang}>
      <SheetHeading
        title={t('lang.title')}
        subtitle={t('lang.subtitle')}
      />
      <View style={styles.list}>
        {languages.map(l => (
          <RadioRow
            key={l.id}
            title={l.native}
            subtitle={l.en}
            selected={state.language === l.id}
            onPress={() => {
              void actions.setLanguage(l.id);
            }}
            titleWeight="700"
          />
        ))}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  list: {gap: 9, marginTop: 16},
});
