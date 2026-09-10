import React, {useState} from 'react';
import {ActivityIndicator, Pressable, StyleSheet, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {AppText} from '../../components/common/AppText';
import {PopIn} from '../../components/feedback/PopIn';
import {Banner} from '../../components/feedback/Banner';
import {CheckIcon} from '../../components/common/Icons';
import {OtpInput} from '../../components/inputs/OtpInput';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {orderApi} from '../../services/api/orderApi';
import {pickDocumentImage} from '../../services/media/pickDocumentImage';
import {colors} from '../../theme';

export function PhotoScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const taken = state.photoTaken;
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState('');
  const [loading, setLoading] = useState(false);
  const [photoId, setPhotoId] = useState<string | null>(null);
  const [capturing, setCapturing] = useState(false);

  const canConfirm = taken && otp.length === 4 && !!photoId;

  const capturePhoto = async () => {
    if (capturing || loading) {
      return;
    }
    if (!state.activeId) {
      return;
    }
    const picked = await pickDocumentImage('Proof of delivery');
    if (!picked) {
      return;
    }
    setCapturing(true);
    setOtpError('');
    try {
      const result = await orderApi.uploadProofPhoto(state.activeId, picked.uri, {
        mimeType: picked.mimeType,
        fileName: picked.fileName,
      });
      if (!result.ok) {
        setOtpError(result.error || 'Photo upload failed. Please try again.');
        return;
      }
      setPhotoId(result.data?.photoId || 'uploaded');
      if (!state.photoTaken) {
        actions.togglePhoto();
      }
    } finally {
      setCapturing(false);
    }
  };

  async function handleConfirm() {
    if (!state.activeId) return;
    setLoading(true);
    setOtpError('');
    try {
      const result = await orderApi.confirmDelivery(state.activeId, otp, {
        photo: true,
        photoId: photoId || undefined,
      });
      if (!result.ok) {
        setOtpError(result.error || 'Incorrect OTP. Please try again.');
        return;
      }
      actions.setFlow('complete');
      nav.navigate('Complete');
    } catch {
      setOtpError('Could not confirm delivery. Please retry.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => nav.navigate('Nav')} hitSlop={10}>
          <AppText style={styles.back}>‹</AppText>
        </Pressable>
        <View>
          <AppText style={styles.title}>Proof of Delivery</AppText>
          <AppText style={styles.sub}>Photo + customer OTP required</AppText>
        </View>
      </View>

      <View style={styles.body}>
        <Pressable
          onPress={() => void capturePhoto()}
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
              <PopIn style={styles.captured}>
                <CheckIcon size={34} strokeWidth={3} />
              </PopIn>
              <AppText style={styles.boxTitle}>
                {capturing ? 'Uploading photo…' : 'Photo captured'}
              </AppText>
              <AppText style={styles.boxSub}>Tap to retake</AppText>
            </View>
          ) : (
            <View style={styles.center}>
              <View style={styles.cameraTile}>
                <AppText style={styles.cameraEmoji}>📷</AppText>
              </View>
              <AppText style={styles.boxTitle}>Tap to capture photo</AppText>
              <AppText style={styles.boxSub}>
                Show the package at the door
              </AppText>
            </View>
          )}
        </Pressable>

        <Banner
          tone="warning"
          icon="💡"
          text="Make sure the package and door number are clearly visible for a valid delivery proof."
          style={styles.tip}
        />

        <View style={styles.otpSection}>
          <AppText style={styles.otpLabel}>Customer delivery OTP</AppText>
          <AppText style={styles.otpHint}>
            Ask the customer for the 4-digit code shown in their app
          </AppText>
          <View style={styles.otpWrap}>
            <OtpInput value={otp} onChange={setOtp} />
          </View>
          {!!otpError && (
            <AppText style={styles.otpError}>{otpError}</AppText>
          )}
        </View>
      </View>

      <View style={styles.footer}>
        {loading ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <PrimaryButton
            label="Confirm Delivery"
            onPress={handleConfirm}
            disabled={!canConfirm}
          />
        )}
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
  back: {fontWeight: '700', fontSize: 22, color: colors.textSecondary},
  title: {fontWeight: '800', fontSize: 18, color: colors.ink},
  sub: {fontWeight: '400', fontSize: 12, color: colors.textMuted},
  body: {flex: 1, padding: 16},
  box: {
    height: 220,
    borderRadius: 16,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {alignItems: 'center'},
  captured: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraTile: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraEmoji: {fontSize: 28},
  boxTitle: {fontWeight: '700', fontSize: 15, color: colors.ink, marginTop: 14},
  boxSub: {
    fontWeight: '400',
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  tip: {marginTop: 16},
  otpSection: {marginTop: 24},
  otpLabel: {fontWeight: '700', fontSize: 15, color: colors.ink},
  otpHint: {
    fontWeight: '400',
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
    marginBottom: 12,
  },
  otpWrap: {alignItems: 'flex-start'},
  otpError: {
    fontWeight: '500',
    fontSize: 13,
    color: colors.danger,
    marginTop: 8,
  },
  footer: {padding: 16, borderTopWidth: 1, borderTopColor: colors.divider},
});
