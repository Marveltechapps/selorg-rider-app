import React from 'react';
import {StyleSheet, View} from 'react-native';
import {BottomSheet} from './BottomSheet';
import {SheetHeading} from './SheetHeading';
import {RadioRow} from '../inputs/RadioRow';
import {useRider} from '../../store/RiderContext';
import {LANGUAGES} from '../../mock';

/** Settings → "Choose language" sheet. */
export function LanguageSheet() {
  const {state, actions} = useRider();
  return (
    <BottomSheet visible={state.langOpen} onClose={actions.closeLang}>
      <SheetHeading
        title="Choose language"
        subtitle="App text will switch to your selection"
      />
      <View style={styles.list}>
        {LANGUAGES.map(l => (
          <RadioRow
            key={l.id}
            title={l.native}
            subtitle={l.en}
            selected={state.language === l.id}
            onPress={() => actions.setLanguage(l.id)}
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
