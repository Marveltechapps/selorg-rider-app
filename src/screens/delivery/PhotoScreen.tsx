import React, {useEffect, useState} from 'react';
import {ActivityIndicator, Pressable, StyleSheet, TextInput, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {AppText} from '../../components/common/AppText';
import {PopIn} from '../../components/feedback/PopIn';
import {Banner} from '../../components/feedback/Banner';
import {BackArrowIcon, CheckIcon, CameraIcon, InfoIcon} from '../../components/common/Icons';
import {Checkbox} from '../../components/inputs/Checkbox';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {orderApi} from '../../services/api/orderApi';
import {activeOrder} from '../../store/selectors';
import {captureCameraPhoto, ensureCameraPermission} from '../../services/media/pickDocumentImage';
import {colors} from '../../theme';

function savedPhotoId(value?: string | null): string | null {
  return value && /^[a-f\d]{24}$/i.test(value) ? value : null;
}

export function PhotoScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const taken = state.photoTaken;
  const a = activeOrder(state);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [photoId, setPhotoId] = useState<string | null>(null);
  const [capturing, setCapturing] = useState(false);
  // COD state — seeded from the order in state, refreshed from order detail
  const [isCod, setIsCod] = useState(a?.paymentMode === 'cod');
  const [codAmount, setCodAmount] = useState<number | null>(a?.codAmount ?? null);
  const [codConfirmed, setCodConfirmed] = useState(false);
  const [noContact, setNoContact] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void ensureCameraPermission().then(ok => {
      if (!cancelled) {
        setCameraReady(ok);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Fetch fresh payment mode + COD amount in case they weren't populated at accept time
  useEffect(() => {
    const orderId = state.activeId;
    if (!orderId) {
      return;
    }
    let cancelled = false;
    (async () => {
      const detail = await orderApi.getOrderDetail(orderId);
      if (cancelled || !detail.ok || !detail.data) {
        return;
      }
      const mode = detail.data.paymentMode;
      const amt = detail.data.codAmount;
      if (mode === 'cod' && amt != null && amt > 0) {
        setIsCod(true);
        setCodAmount(amt);
      } else {
        setIsCod(false);
        setCodAmount(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [state.activeId]);

  const [otp, setOtp] = useState('');
  const otpValid = otp.length === 0 || otp.length === 4;
  // Cash must be handed over in person, so COD orders never allow no-contact.
  const noContactApplied = noContact && !isCod;
  const canConfirm =
    taken && !!photoId && otpValid && (!isCod || codConfirmed);

  const capturePhoto = async () => {
    if (capturing || loading) {
      return;
    }
    if (!state.activeId) {
      return;
    }
    const allowed = await ensureCameraPermission();
    setCameraReady(allowed);
    if (!allowed) {
      return;
    }
    const picked = await captureCameraPhoto();
    if (!picked) {
      return;
    }
    setCapturing(true);
    setError('');
    try {
      const result = await orderApi.uploadProofPhoto(state.activeId, picked.uri, {
        mimeType: picked.mimeType,
        fileName: picked.fileName,
      });
      if (!result.ok) {
        setError(result.error || 'Photo upload failed. Please try again.');
        return;
      }
      const id = savedPhotoId(result.data?.photoId);
      if (!id) {
        setError('The photo did not save. Please take it again.');
        return;
      }
      setPhotoId(id);
      if (!state.photoTaken) {
        actions.togglePhoto();
      }
    } finally {
      setCapturing(false);
    }
  };

  async function handleConfirm() {
    if (!state.activeId) {return;}
    setLoading(true);
    setError('');
    try {
      const id = savedPhotoId(photoId);
      if (!id) {
        setError('Take a photo of the package before confirming.');
        return;
      }
      const result = await orderApi.confirmDelivery(state.activeId, otp, {
        photo: true,
        photoId: id,
        noContactDelivery: noContactApplied || undefined,
        ...(isCod && codAmount != null ? {codCollected: codAmount} : {}),
      });
      if (!result.ok) {
        setError(result.error || 'Could not confirm delivery. Please retry.');
        return;
      }
      actions.setFlow('complete');
      nav.navigate('Complete', result.data?.summary);
    } catch {
      setError('Could not confirm delivery. Please retry.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => nav.navigate('Nav')} hitSlop={10}>
          <BackArrowIcon size={20} color={colors.textSecondary} />
        </Pressable>
        <View>
          <AppText style={styles.title}>Proof of Delivery</AppText>
          <AppText style={styles.sub}>
            Photo of the package · customer code optional
          </AppText>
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
                <CameraIcon size={36} color={colors.textFaint} />
              </View>
              <AppText style={styles.boxTitle}>
                {cameraReady ? 'Tap to capture photo' : 'Allow camera to take the photo'}
              </AppText>
              <AppText style={styles.boxSub}>
                {cameraReady
                  ? 'Show the package at the door'
                  : 'Camera access is required for proof of delivery'}
              </AppText>
            </View>
          )}
        </Pressable>

        <Banner
          tone="warning"
          icon={<InfoIcon size={14} color={colors.info} />}
          text="Make sure the package and door number are clearly visible for a valid delivery proof."
          style={styles.tip}
        />

        {!noContactApplied && (
          <View style={styles.otpRow}>
            <AppText style={styles.codTitle}>Customer delivery code</AppText>
            <AppText style={styles.codSub}>
              Optional — ask the customer for the 4-digit code in their app
            </AppText>
            <TextInput
              value={otp}
              onChangeText={v => setOtp(v.replace(/\D/g, '').slice(0, 4))}
              keyboardType="number-pad"
              maxLength={4}
              placeholder="• • • •"
              placeholderTextColor={colors.textFaint}
              style={[styles.otpInput, !otpValid && styles.otpInputError]}
            />
          </View>
        )}

        {!isCod && (
          <Pressable
            onPress={() => setNoContact(prev => !prev)}
            style={[styles.noContactRow, noContact && styles.noContactRowOn]}>
            <Checkbox
              checked={noContact}
              onToggle={() => setNoContact(prev => !prev)}
              boxOnly
            />
            <View style={styles.noContactText}>
              <AppText style={styles.codTitle}>No-contact delivery</AppText>
              <AppText style={styles.codSub}>
                Customer not present — leave the package at the door
              </AppText>
            </View>
          </Pressable>
        )}

        {!!error && <AppText style={styles.errorText}>{error}</AppText>}

        {isCod && codAmount != null && codAmount > 0 && (
          <Pressable
            onPress={() => setCodConfirmed(prev => !prev)}
            style={[styles.codRow, codConfirmed && styles.codRowConfirmed]}>
            <Checkbox
              checked={codConfirmed}
              onToggle={() => setCodConfirmed(prev => !prev)}
              boxOnly
            />
            <View style={styles.codText}>
              <AppText style={styles.codTitle}>
                Collect ₹{codAmount} cash
              </AppText>
              <AppText style={styles.codSub}>
                COD order — tap to confirm cash collected
              </AppText>
            </View>
          </Pressable>
        )}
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
  boxTitle: {fontWeight: '700', fontSize: 15, color: colors.ink, marginTop: 14},
  boxSub: {
    fontWeight: '400',
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  tip: {marginTop: 16},
  errorText: {
    fontWeight: '500',
    fontSize: 13,
    color: colors.danger,
    marginTop: 8,
  },
  footer: {padding: 16, borderTopWidth: 1, borderTopColor: colors.divider},
  codRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 16,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.neutralTile,
    backgroundColor: colors.fieldBg,
  },
  codRowConfirmed: {
    borderColor: 'rgba(35,114,39,.3)',
    backgroundColor: colors.primaryTint06,
  },
  codText: {flex: 1},
  codTitle: {fontWeight: '700', fontSize: 14, color: colors.ink},
  codSub: {fontWeight: '400', fontSize: 12, color: colors.textMuted, marginTop: 2},
  noContactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 16,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.neutralTile,
    backgroundColor: colors.fieldBg,
  },
  noContactRowOn: {
    borderColor: 'rgba(59,130,246,.3)',
    backgroundColor: '#EFF6FF',
  },
  noContactText: {flex: 1},
  otpRow: {marginTop: 16},
  otpInput: {
    marginTop: 8,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.neutralTile,
    backgroundColor: colors.fieldBg,
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 8,
    color: colors.ink,
  },
  otpInputError: {borderColor: colors.danger},
});
