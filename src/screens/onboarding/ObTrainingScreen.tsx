import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {ObStepLayout} from './ObStepLayout';
import {AppText} from '../../components/common/AppText';
import {GradientView} from '../../components/common/GradientView';
import {Checkbox} from '../../components/inputs/Checkbox';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {obKitCount} from '../../store/selectors';
import {KIT_LIST} from '../../mock';
import {colors} from '../../theme';

export function ObTrainingScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const kit = obKitCount(state);
  const ready = state.obVideo && kit === KIT_LIST.length;

  return (
    <ObStepLayout
      step={5}
      title="Training & kit"
      subtitle="Watch the intro and confirm your kit"
      onBack={() => nav.goBack()}
      footer={
        <PrimaryButton
          label="Review & Submit"
          onPress={() => nav.navigate('ObReview')}
          disabled={!ready}
        />
      }>
      <Pressable onPress={actions.playVideo}>
        <GradientView
          colors={
            state.obVideo
              ? [colors.primary, colors.primaryDark]
              : ['#1f2937', '#111827']
          }
          angle={135}
          style={styles.video}>
          {state.obVideo ? (
            <View style={styles.videoCenter}>
              <AppText style={styles.videoCheck}>✓</AppText>
              <AppText style={styles.videoDone}>Training completed</AppText>
            </View>
          ) : (
            <View style={styles.videoCenter}>
              <View style={styles.playCircle}>
                <AppText style={styles.playIcon}>▶</AppText>
              </View>
              <AppText style={styles.videoPending}>
                Rider onboarding · 3 min
              </AppText>
            </View>
          )}
        </GradientView>
      </Pressable>

      <AppText style={styles.kitLabel}>
        Confirm you've received your kit ({kit}/{KIT_LIST.length})
      </AppText>
      <View style={styles.list}>
        {KIT_LIST.map(k => {
          const done = !!state.obKit[k.id];
          return (
            <Pressable
              key={k.id}
              onPress={() => actions.toggleObKit(k.id)}
              style={[
                styles.row,
                {
                  borderColor: done ? 'rgba(35,114,39,.3)' : colors.neutralTile,
                  backgroundColor: done ? colors.primaryTint06 : colors.white,
                },
              ]}>
              <Checkbox
                checked={done}
                onToggle={() => actions.toggleObKit(k.id)}
                boxOnly
              />
              <AppText style={styles.kitIcon}>{k.icon}</AppText>
              <AppText style={styles.kitItemLabel}>{k.label}</AppText>
            </Pressable>
          );
        })}
      </View>
    </ObStepLayout>
  );
}

const styles = StyleSheet.create({
  video: {
    height: 190,
    borderRadius: 16,
    marginTop: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoCenter: {alignItems: 'center'},
  videoCheck: {fontSize: 30, color: colors.white},
  videoDone: {
    fontWeight: '700',
    fontSize: 14,
    color: colors.white,
    marginTop: 6,
  },
  playCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playIcon: {color: colors.primary, fontSize: 20, marginLeft: 3},
  videoPending: {
    fontWeight: '700',
    fontSize: 13,
    color: colors.white,
    marginTop: 12,
  },
  kitLabel: {
    fontWeight: '700',
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 22,
    marginBottom: 12,
  },
  list: {gap: 10},
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: 12,
    borderWidth: 1,
  },
  kitIcon: {fontSize: 18},
  kitItemLabel: {flex: 1, fontWeight: '600', fontSize: 13, color: colors.ink},
});
