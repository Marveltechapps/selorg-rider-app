import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {ObStepLayout} from './ObStepLayout';
import {AppText} from '../../components/common/AppText';
import {EmojiIcon} from '../../components/common/EmojiIcon';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {obDocsCount} from '../../store/selectors';
import {DOC_LIST} from '../../mock';
import {colors} from '../../theme';

export function ObKycScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const count = obDocsCount(state);
  const allDone = count === DOC_LIST.length;

  return (
    <ObStepLayout
      step={4}
      title="Upload documents"
      subtitle="Verify your identity & vehicle"
      onBack={() => nav.goBack()}
      headerRight={
        <AppText style={styles.count}>
          {count}/{DOC_LIST.length}
        </AppText>
      }
      footer={
        <PrimaryButton
          label={allDone ? 'Continue' : 'Upload all documents to continue'}
          onPress={() => nav.navigate('ObTraining')}
          disabled={!allDone}
        />
      }>
      <View style={styles.list}>
        {DOC_LIST.map(d => {
          const done = !!state.obDocs[d.code];
          return (
            <View
              key={d.code}
              style={[
                styles.row,
                {
                  borderColor: done ? 'rgba(35,114,39,.3)' : colors.neutralTile,
                  backgroundColor: done ? colors.primaryTint06 : colors.white,
                },
              ]}>
              <EmojiIcon
                glyph={d.icon}
                size={17}
                tile={{size: 38, radius: 11, bg: colors.primaryTint08}}
              />
              <View style={styles.text}>
                <AppText style={styles.label}>{d.label}</AppText>
                <AppText style={styles.sub}>{d.sub}</AppText>
              </View>
              <Pressable
                onPress={() => actions.toggleObDoc(d.code)}
                style={[
                  styles.badge,
                  {
                    backgroundColor: done
                      ? colors.primaryTint12
                      : colors.primary,
                  },
                ]}>
                <AppText
                  style={[
                    styles.badgeText,
                    {color: done ? colors.primary : colors.white},
                  ]}>
                  {done ? '✓ Uploaded' : 'Upload'}
                </AppText>
              </Pressable>
            </View>
          );
        })}
      </View>
    </ObStepLayout>
  );
}

const styles = StyleSheet.create({
  count: {fontWeight: '800', fontSize: 15, color: colors.primary},
  list: {gap: 10},
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  text: {flex: 1},
  label: {fontWeight: '700', fontSize: 13, color: colors.ink},
  sub: {fontWeight: '400', fontSize: 11, color: colors.textMuted},
  badge: {borderRadius: 999, paddingVertical: 5, paddingHorizontal: 11},
  badgeText: {fontWeight: '700', fontSize: 11},
});
