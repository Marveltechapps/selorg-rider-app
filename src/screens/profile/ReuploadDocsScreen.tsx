import React, {useState} from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import {Screen} from '../../components/common/Screen';
import {AppText} from '../../components/common/AppText';
import {ScreenHeader} from '../../components/headers/ScreenHeader';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {
  IdCardIcon,
  CreditCardIcon,
  LicenceIcon,
  CarRegIcon,
  ShieldDocIcon,
  CheckCircleSolidIcon,
  AlertCircleIcon,
  CameraIcon,
} from '../../components/common/Icons';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {profileApi, type KycDocumentType, type KycDocumentSide} from '../../services/api/profileApi';
import {
  captureFacePhoto,
  pickDocumentImage,
  type PickedDocumentImage,
} from '../../services/media/pickDocumentImage';
import {
  bankDetailsError,
  normalizeIfsc,
  sanitizeBankAccount,
} from '../../utils/validation';
import {colors, radius} from '../../theme';

type UploadState = 'idle' | 'uploading' | 'done' | 'error';

const ITEM_LABEL: Record<string, string> = {
  face_photo:   'Face Photo',
  aadhar_front: 'Aadhaar Card – Front',
  aadhar_back:  'Aadhaar Card – Back',
  pan_front:    'PAN Card – Front',
  pan_back:     'PAN Card – Back',
  dl:           'Driving Licence',
  rc:           'RC Book',
  ins:          'Vehicle Insurance',
  bank_details: 'Bank Account Details',
};

const ITEM_SUB: Record<string, string> = {
  face_photo:   'Clear selfie in good lighting',
  aadhar_front: 'Front side of Aadhaar card',
  aadhar_back:  'Back side of Aadhaar card',
  pan_front:    'Front side of PAN card',
  pan_back:     'Back side of PAN card',
  dl:           'Driving licence document',
  rc:           'Vehicle registration certificate',
  ins:          'Vehicle insurance certificate',
  bank_details: 'Bank passbook / cancelled cheque',
};

/** KYC document uploads; face_photo and bank_details have their own flows below. */
const ITEM_UPLOAD: Record<string, {type: KycDocumentType; side?: KycDocumentSide} | null> = {
  face_photo:   null,
  aadhar_front: {type: 'aadhar', side: 'front'},
  aadhar_back:  {type: 'aadhar', side: 'back'},
  pan_front:    {type: 'pan', side: 'front'},
  pan_back:     {type: 'pan', side: 'back'},
  dl:           {type: 'dl'},
  rc:           {type: 'rc'},
  ins:          {type: 'ins'},
  bank_details: null,
};

function DocIcon({itemKey, size = 20, color}: {itemKey: string; size?: number; color: string}) {
  switch (itemKey) {
    case 'aadhar_front':
    case 'aadhar_back':  return <IdCardIcon size={size} color={color} />;
    case 'pan_front':
    case 'pan_back':     return <CreditCardIcon size={size} color={color} />;
    case 'dl':           return <LicenceIcon size={size} color={color} />;
    case 'rc':           return <CarRegIcon size={size} color={color} />;
    case 'ins':          return <ShieldDocIcon size={size} color={color} />;
    default:             return <IdCardIcon size={size} color={color} />;
  }
}

export function ReuploadDocsScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const items = state.docsRequiredItems;
  const message = state.docsRequiredMessage;

  const [uploadStates, setUploadStates] = useState<Record<string, UploadState>>({});

  function setItemState(key: string, s: UploadState) {
    setUploadStates(prev => ({...prev, [key]: s}));
  }

  const [bankOpen, setBankOpen] = useState(false);
  const [bankHolder, setBankHolder] = useState(state.epName || '');
  const [bankAcc, setBankAcc] = useState('');
  const [bankAccConfirm, setBankAccConfirm] = useState('');
  const [bankIfsc, setBankIfsc] = useState('');
  const [bankError, setBankError] = useState('');

  const bankErrorMessage = bankDetailsError({
    accountHolderName: bankHolder,
    accountNumber: bankAcc,
    confirmAccountNumber: bankAccConfirm,
    ifscCode: bankIfsc,
  });
  const bankValid = !bankErrorMessage;

  async function submitBank() {
    if (!bankValid) {
      setBankError(bankErrorMessage || 'Enter valid bank details');
      return;
    }
    setBankError('');
    setItemState('bank_details', 'uploading');
    const result = await profileApi.addBankAccount({
      accountHolderName: bankHolder.trim(),
      accountNumber: bankAcc,
      ifscCode: normalizeIfsc(bankIfsc),
    });
    if (result.ok) {
      setItemState('bank_details', 'done');
      setBankOpen(false);
    } else {
      setItemState('bank_details', 'error');
      setBankError(
        (result.error || 'Could not save bank details').replace(/\d{6,}/g, '****'),
      );
    }
  }

  async function handleFace() {
    try {
      setItemState('face_photo', 'uploading');
      const picked = await captureFacePhoto();
      if (!picked) {
        setItemState('face_photo', 'idle');
        return;
      }
      const result = await profileApi.submitFacePhoto(picked.uri, {
        fileName: picked.fileName,
        mimeType: picked.mimeType,
      });
      setItemState('face_photo', result.ok ? 'done' : 'error');
    } catch {
      setItemState('face_photo', 'error');
    }
  }

  async function handleUpload(key: string) {
    if (key === 'face_photo') {
      await handleFace();
      return;
    }
    if (key === 'bank_details') {
      setBankOpen(open => !open);
      return;
    }
    const uploadCfg = ITEM_UPLOAD[key];
    if (!uploadCfg) {
      return;
    }
    try {
      setItemState(key, 'uploading');
      const picked: PickedDocumentImage | null = await pickDocumentImage();
      if (!picked) {
        setItemState(key, 'idle');
        return;
      }
      const result = await profileApi.uploadDocument(uploadCfg.type, picked.uri, {
        side: uploadCfg.side,
        fileName: picked.fileName,
        mimeType: picked.mimeType,
      });
      if (result.ok) {
        setItemState(key, 'done');
      } else {
        setItemState(key, 'error');
      }
    } catch {
      setItemState(key, 'error');
    }
  }

  const isSupported = (k: string) =>
    k === 'face_photo' || k === 'bank_details' || !!ITEM_UPLOAD[k];
  const allUploadable = items.filter(isSupported);
  const allDone = allUploadable.length > 0 && allUploadable.every(k => uploadStates[k] === 'done');

  function handleDone() {
    // Clear the docs required modal items so it won't show again
    actions.patch({docsRequiredItems: [], docsRequiredMessage: ''});
    nav.goBack();
  }

  return (
    <Screen background={colors.white} contentContainerStyle={styles.body}>
      <ScreenHeader title="Re-upload Documents" onBack={() => nav.goBack()} />

      {/* Admin message */}
      {!!message && (
        <View style={styles.messageBanner}>
          <AlertCircleIcon size={15} color="#92400E" />
          <AppText style={styles.messageText}>{message}</AppText>
        </View>
      )}

      <AppText style={styles.subtitle}>
        The following documents have been requested by admin. Upload a clear photo of each.
      </AppText>

      <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
        {items.map(key => {
          const label = ITEM_LABEL[key] ?? key;
          const sub = ITEM_SUB[key] ?? '';
          const canUpload = isSupported(key);
          const actionLabel =
            key === 'face_photo' ? 'Take selfie' : key === 'bank_details' ? 'Add' : 'Upload';
          const uState = uploadStates[key] ?? 'idle';

          return (
            <React.Fragment key={key}>
            <View style={[styles.card, uState === 'done' && styles.cardDone]}>
              <View style={[styles.iconTile, uState === 'done' && styles.iconTileDone]}>
                {uState === 'done'
                  ? <CheckCircleSolidIcon size={20} color={colors.primary} />
                  : <DocIcon itemKey={key} size={20} color={uState === 'error' ? colors.danger : colors.primary} />
                }
              </View>
              <View style={styles.cardBody}>
                <AppText style={styles.cardLabel}>{label}</AppText>
                <AppText style={styles.cardSub}>{sub}</AppText>
                {uState === 'error' && (
                  <AppText style={styles.errorText}>Upload failed — tap to retry</AppText>
                )}
              </View>
              {canUpload ? (
                uState === 'uploading' ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : uState === 'done' ? (
                  <View style={styles.doneBadge}>
                    <AppText style={styles.doneBadgeText}>Uploaded</AppText>
                  </View>
                ) : (
                  <Pressable style={styles.uploadBtn} onPress={() => handleUpload(key)}>
                    <CameraIcon size={14} color={colors.white} />
                    <AppText style={styles.uploadBtnText}>
                      {uState === 'error' ? 'Retry' : actionLabel}
                    </AppText>
                  </Pressable>
                )
              ) : (
                <View style={styles.infoOnly}>
                  <AppText style={styles.infoOnlyText}>Contact support</AppText>
                </View>
              )}
            </View>
            {key === 'bank_details' && bankOpen && uState !== 'done' && (
              <View style={styles.bankForm}>
                <TextInput
                  style={styles.input}
                  placeholder="Account holder name"
                  placeholderTextColor={colors.textMuted}
                  value={bankHolder}
                  onChangeText={setBankHolder}
                  autoCapitalize="words"
                />
                <TextInput
                  style={styles.input}
                  placeholder="Account number"
                  placeholderTextColor={colors.textMuted}
                  value={bankAcc}
                  onChangeText={t => setBankAcc(sanitizeBankAccount(t))}
                  keyboardType="number-pad"
                  maxLength={18}
                  secureTextEntry
                />
                <TextInput
                  style={styles.input}
                  placeholder="Confirm account number"
                  placeholderTextColor={colors.textMuted}
                  value={bankAccConfirm}
                  onChangeText={t => setBankAccConfirm(sanitizeBankAccount(t))}
                  keyboardType="number-pad"
                  maxLength={18}
                />
                <TextInput
                  style={styles.input}
                  placeholder="IFSC code (e.g. HDFC0001234)"
                  placeholderTextColor={colors.textMuted}
                  value={bankIfsc}
                  onChangeText={t => setBankIfsc(normalizeIfsc(t))}
                  autoCapitalize="characters"
                  maxLength={11}
                />
                {!!bankError && <AppText style={styles.errorText}>{bankError}</AppText>}
                <PrimaryButton label="Save bank details" onPress={() => { void submitBank(); }} disabled={!bankValid} />
              </View>
            )}
            </React.Fragment>
          );
        })}
      </ScrollView>

      <View style={styles.footer}>
        <PrimaryButton
          label={allDone ? 'Done — Documents Submitted' : 'Upload All & Done'}
          onPress={handleDone}
          disabled={!allDone && allUploadable.length > 0}
        />
        {!allDone && (
          <Pressable style={styles.skipBtn} onPress={() => nav.goBack()}>
            <AppText style={styles.skipText}>I'll do this later</AppText>
          </Pressable>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24, flex: 1},
  messageBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: radius.md,
    padding: 12,
    marginTop: 16,
  },
  messageText: {flex: 1, fontWeight: '500', fontSize: 13, color: '#78350F', lineHeight: 18},
  subtitle: {
    fontWeight: '400',
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 12,
    marginBottom: 16,
    lineHeight: 18,
  },
  list: {flex: 1},
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: radius.xl,
    backgroundColor: '#FFF5F5',
    marginBottom: 10,
  },
  cardDone: {
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  iconTile: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconTileDone: {backgroundColor: colors.primaryTint},
  cardBody: {flex: 1},
  cardLabel: {fontWeight: '700', fontSize: 13, color: colors.ink},
  cardSub: {fontWeight: '400', fontSize: 11, color: colors.textMuted, marginTop: 2},
  errorText: {fontWeight: '600', fontSize: 11, color: colors.danger, marginTop: 3},
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primaryFill,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  uploadBtnText: {fontWeight: '700', fontSize: 12, color: colors.onPrimaryFill},
  doneBadge: {
    backgroundColor: colors.primaryTint,
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  doneBadgeText: {fontWeight: '700', fontSize: 11, color: colors.primary},
  infoOnly: {
    backgroundColor: colors.fieldBg,
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  infoOnlyText: {fontWeight: '600', fontSize: 11, color: colors.textMuted},
  bankForm: {
    gap: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    marginTop: -4,
    marginBottom: 10,
  },
  input: {
    backgroundColor: colors.fieldBg,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.ink,
  },
  footer: {gap: 10, paddingTop: 12},
  skipBtn: {alignItems: 'center', paddingVertical: 8},
  skipText: {fontWeight: '600', fontSize: 13, color: colors.textMuted},
});
