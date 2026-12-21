import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {AppText} from '../../components/common/AppText';
import {PopIn} from '../../components/feedback/PopIn';
import {BackArrowIcon, CheckIcon, CameraIcon} from '../../components/common/Icons';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {selectBulk} from '../../store/selectors';
import {bulkApi, completedSummaryFrom} from '../../services/api/bulkApi';
import {pickDocumentImage} from '../../services/media/pickDocumentImage';
import {getCurrentPosition} from '../../services/location/locationTracker';
import {Checkbox} from '../../components/inputs/Checkbox';
import {codCollectedForStop} from '../../types/domain';
import {colors} from '../../theme';

export function BulkVerifyScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const b = selectBulk(state);
  const taken = state.bulkPhotoTaken;
  const [photoId, setPhotoId] = React.useState<string | null>(null);
  const [capturing, setCapturing] = React.useState(false);
  const [error, setError] = React.useState('');
  const [cashConfirmed, setCashConfirmed] = React.useState(false);

  const stopLabel = b.current ? `Stop ${b.current.idx + 1} of ${b.total}` : '';
  const codDue = codCollectedForStop(b.current);
  const cashReady = codDue == null || cashConfirmed;

  React.useEffect(() => {
    setCashConfirmed(false);
  }, [b.current?.id]);

  const capturePhoto = async () => {
    if (capturing || !b.current?.id) {
      return;
    }
    const picked = await pickDocumentImage('Proof of delivery');
    if (!picked) {
      return;
    }
    setCapturing(true);
    setError('');
    try {
      const result = await bulkApi.uploadProofPhoto(b.current.id, picked.uri, {
        mimeType: picked.mimeType,
        fileName: picked.fileName,
      });
      if (!result.ok) {
        setError(result.error || 'Photo upload failed. Please try again.');
        return;
      }
      const id = result.data?.photoId;
      if (!id || !/^[a-f\d]{24}$/i.test(id)) {
        setError('The photo did not save. Please take it again.');
        return;
      }
      setPhotoId(id);
      if (!state.bulkPhotoTaken) {
        actions.toggleBulkPhoto();
      }
    } finally {
      setCapturing(false);
    }
  };

  const confirm = async () => {
    if (!taken || !b.current?.id || !photoId || !cashReady) {
      return;
    }
    const point = await getCurrentPosition().catch(() => null);
    if (!point) {
      setError('Turn on location to confirm this delivery.');
      return;
    }
    const result = await bulkApi.markDelivered(b.current.id, {
      photo: true,
      photoId,
      location: {latitude: point.latitude, longitude: point.longitude},
      ...(codDue != null ? {codCollected: codDue} : {}),
    });
    if (!result.ok) {
      setError(result.error || 'Could not confirm delivery.');
      return;
    }
    const willFinish =
      Object.keys({...state.bulkStatuses, [b.currentIdx]: 'delivered'})
        .length === b.total;
    const summary = completedSummaryFrom(result.data);
    if (summary) {
      actions.patch({bulkSummary: summary});
    }
    actions.confirmBulkDelivery();
    nav.navigate(willFinish ? 'BulkComplete' : 'BulkActive');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => nav.navigate('BulkActive')} hitSlop={10}>
          <BackArrowIcon size={20} color={colors.textSecondary} />
        </Pressable>
        <View>
          <AppText style={styles.title}>Proof of Delivery</AppText>
          <AppText style={styles.sub}>{stopLabel}</AppText>
        </View>
      </View>

      <View style={styles.body}>
        <Pressable
          onPress={() => { void capturePhoto(); }}
          disabled={capturing}
          style={[
            styles.box,
            {
              borderColor: taken ? colors.primary : '#D1D5DB',
              backgroundColor: taken ? colors.primaryTint06 : colors.fieldBg,
            },
          ]}>
          {taken ? (
            <View style={styles.center}>
              <PopIn style={styles.capturedTile}>
                <CheckIcon size={32} strokeWidth={3} />
              </PopIn>
              <AppText style={styles.boxTitle}>
                {capturing ? 'Uploading photo…' : 'Photo captured'}
              </AppText>
              <AppText style={styles.boxSub}>Tap to retake</AppText>
            </View>
          ) : (
            <View style={styles.center}>
              <View style={styles.cameraTile}>
                <CameraIcon size={36} color={colors.textFaint} />
              </View>
              <AppText style={styles.boxTitle}>Tap to capture photo</AppText>
              <AppText style={styles.boxSub}>
                Show the package at the door
              </AppText>
            </View>
          )}
        </Pressable>
      </View>

      {codDue != null && (
        <Pressable
          onPress={() => setCashConfirmed(prev => !prev)}
          style={[styles.codRow, cashConfirmed && styles.codRowConfirmed]}>
          <Checkbox
            checked={cashConfirmed}
            onToggle={() => setCashConfirmed(prev => !prev)}
            boxOnly
          />
          <View style={styles.codText}>
            <AppText style={styles.codTitle}>Collect ₹{codDue} cash</AppText>
            <AppText style={styles.boxSub}>COD stop — tap to confirm cash collected</AppText>
          </View>
        </Pressable>
      )}

      {!!error && (
        <AppText style={styles.err}>{error}</AppText>
      )}

      <View style={styles.footer}>
        <PrimaryButton
          label="Confirm Delivery"
          onPress={confirm}
          disabled={!taken || !photoId || capturing || !cashReady}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: colors.white},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  title: {fontWeight: '800', fontSize: 18, color: colors.ink},
  sub: {fontWeight: '400', fontSize: 12, color: colors.textMuted},
  body: {flex: 1, padding: 16},
  box: {
    height: 240,
    borderRadius: 16,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {alignItems: 'center'},
  capturedTile: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraTile: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.bulkTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxTitle: {fontWeight: '700', fontSize: 14, color: colors.ink, marginTop: 12},
  boxSub: {
    fontWeight: '400',
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  codRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.neutralTile,
    backgroundColor: colors.fieldBg,
  },
  codRowConfirmed: {borderColor: `rgba(${colors.primaryRgb},.3)`, backgroundColor: colors.primaryTint06},
  codText: {flex: 1},
  codTitle: {fontWeight: '700', fontSize: 14, color: colors.ink},
  err: {
    fontWeight: '600',
    fontSize: 13,
    color: colors.danger,
    textAlign: 'center',
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  footer: {padding: 16, borderTopWidth: 1, borderTopColor: colors.divider},
});
