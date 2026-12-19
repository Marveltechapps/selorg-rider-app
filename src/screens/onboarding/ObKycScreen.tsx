import React, {useCallback, useState} from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {SafeAreaView, useSafeAreaInsets} from 'react-native-safe-area-context';
import {ObStepLayout} from './ObStepLayout';
import {AppText} from '../../components/common/AppText';
import {
  IdCardIcon,
  CreditCardIcon,
  LicenceIcon,
  CarRegIcon,
  ShieldDocIcon,
  CameraIcon,
  CheckCircleSolidIcon,
  AlertCircleIcon,
} from '../../components/common/Icons';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {obDocsCount} from '../../store/selectors';
import {DOC_LIST, TWO_SIDED_DOC_CODES} from '../../mock';
import {
  profileApi,
  type KycDocumentSide,
  type KycDocumentType,
} from '../../services/api/profileApi';
import type {DocumentDto} from '../../types/api';
import {pickDocumentImage} from '../../services/media/pickDocumentImage';
import {colors} from '../../theme';

type DocUiStatus = 'missing' | 'partial' | 'pending' | 'approved' | 'rejected';
type SlotSide = KycDocumentSide | 'file';

const TWO_SIDED = new Set<string>(TWO_SIDED_DOC_CODES);

function isTwoSided(code: string): boolean {
  return TWO_SIDED.has(code);
}

function slotKey(code: string, side: SlotSide): string {
  return `${code}:${side}`;
}

function isCompleteStatus(status: DocUiStatus): boolean {
  return status === 'pending' || status === 'approved';
}

function mapServerStatus(raw: string | undefined, partial: boolean): DocUiStatus {
  const s = (raw || 'missing').toLowerCase();
  if (s === 'approved' || s === 'verified') return 'approved';
  if (s === 'pending') return 'pending';
  if (s === 'rejected') return 'rejected';
  if (partial) return 'partial';
  return 'missing';
}

function findDocRow(docs: DocumentDto[], code: string, side: SlotSide): DocumentDto | undefined {
  const rows = docs.filter(d => d.type.toLowerCase() === code);
  if (side === 'file') return rows[0];
  return rows.find(d => d.side === side) || (side === 'front' ? rows.find(d => !d.side) : undefined);
}

function DocIcon({code, size = 22, color}: {code: string; size?: number; color: string}) {
  switch (code) {
    case 'aadhar': return <IdCardIcon size={size} color={color} />;
    case 'pan':    return <CreditCardIcon size={size} color={color} />;
    case 'dl':     return <LicenceIcon size={size} color={color} />;
    case 'rc':     return <CarRegIcon size={size} color={color} />;
    case 'ins':    return <ShieldDocIcon size={size} color={color} />;
    default:       return <IdCardIcon size={size} color={color} />;
  }
}

function StatusChip({status}: {status: DocUiStatus}) {
  if (status === 'approved') {
    return (
      <View style={[styles.chip, styles.chipApproved]}>
        <CheckCircleSolidIcon size={11} color="#16a34a" />
        <AppText style={[styles.chipText, {color: '#15803d'}]}>Verified</AppText>
      </View>
    );
  }
  if (status === 'pending') {
    return (
      <View style={[styles.chip, styles.chipPending]}>
        <AppText style={[styles.chipText, {color: '#b45309'}]}>Under review</AppText>
      </View>
    );
  }
  if (status === 'rejected') {
    return (
      <View style={[styles.chip, styles.chipRejected]}>
        <AlertCircleIcon size={11} color="#dc2626" />
        <AppText style={[styles.chipText, {color: '#dc2626'}]}>Rejected</AppText>
      </View>
    );
  }
  if (status === 'partial') {
    return (
      <View style={[styles.chip, styles.chipPartial]}>
        <AppText style={[styles.chipText, {color: '#0369a1'}]}>Incomplete</AppText>
      </View>
    );
  }
  return null;
}

export function ObKycScreen() {
  const insets = useSafeAreaInsets();
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const [syncing, setSyncing] = useState(true);
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);
  const [docStatus, setDocStatus] = useState<Record<string, DocUiStatus>>({});
  const [slotUris, setSlotUris] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<{uri: string; title: string} | null>(null);

  const count = obDocsCount(state);
  const allDone = count === DOC_LIST.length;

  const syncFromServer = useCallback(async () => {
    setError('');
    const [stateResult, docsResult] = await Promise.all([
      profileApi.getOnboardingState(),
      profileApi.listDocuments(),
    ]);

    const uploaded: DocumentDto[] =
      docsResult.ok && Array.isArray(docsResult.data) ? docsResult.data : [];

    const nextUris: Record<string, string> = {};
    for (const d of DOC_LIST) {
      if (isTwoSided(d.code)) {
        for (const side of ['front', 'back'] as const) {
          const row = findDocRow(uploaded, d.code, side);
          if (row?.url) nextUris[slotKey(d.code, side)] = row.url;
        }
      } else {
        const row = findDocRow(uploaded, d.code, 'file');
        if (row?.url) nextUris[slotKey(d.code, 'file')] = row.url;
      }
    }

    const nextStatus: Record<string, DocUiStatus> = {};
    const nextDone: Record<string, boolean> = {};

    for (const d of DOC_LIST) {
      const row = stateResult.ok
        ? stateResult.data?.documents?.find(x => x.type.toLowerCase() === d.code)
        : undefined;
      const hasFront = Boolean(nextUris[slotKey(d.code, 'front')]);
      const hasBack = Boolean(nextUris[slotKey(d.code, 'back')]);
      const partial = isTwoSided(d.code) && hasFront !== hasBack;
      const status = mapServerStatus(row?.status, partial);
      nextStatus[d.code] = status;
      nextDone[d.code] = isCompleteStatus(status);
    }

    const docsStep = stateResult.data?.steps?.find(s => s.key === 'documents');
    if (docsStep?.completed) {
      for (const d of DOC_LIST) {
        nextDone[d.code] = true;
        if (nextStatus[d.code] === 'missing' || nextStatus[d.code] === 'partial') {
          nextStatus[d.code] = 'pending';
        }
      }
    }

    setSlotUris(nextUris);
    setDocStatus(nextStatus);
    actions.setObDocs(nextDone);
    setSyncing(false);

    if (!stateResult.ok && stateResult.error) setError(stateResult.error);
    else if (!docsResult.ok && docsResult.error) setError(docsResult.error);
  }, [actions]);

  useFocusEffect(
    useCallback(() => {
      setSyncing(true);
      void syncFromServer();
    }, [syncFromServer]),
  );

  const onUpload = async (code: KycDocumentType, side: SlotSide) => {
    if (uploadingSlot) return;

    const label = DOC_LIST.find(d => d.code === code)?.label || 'document';
    const sideHint = side === 'front' ? ' (front)' : side === 'back' ? ' (back)' : '';
    const picked = await pickDocumentImage(`Upload ${label}${sideHint}`);
    if (!picked) return;

    const key = slotKey(code, side);
    const previousUri = slotUris[key];
    setUploadingSlot(key);
    setError('');
    setSlotUris(prev => ({...prev, [key]: picked.uri}));

    const restorePrevious = () => {
      setSlotUris(prev => {
        const next = {...prev};
        if (previousUri) next[key] = previousUri;
        else delete next[key];
        return next;
      });
    };

    try {
      const result = await profileApi.uploadDocument(code, picked.uri, {
        side: side === 'file' ? undefined : side,
        fileName: picked.fileName,
        mimeType: picked.mimeType || 'image/jpeg',
      });

      if (!result.ok) {
        restorePrevious();
        setError(result.error || 'Upload failed. Please try again.');
        return;
      }

      if (result.data?.url) {
        setSlotUris(prev => ({...prev, [key]: result.data!.url as string}));
      }

      await syncFromServer();
    } catch {
      restorePrevious();
      setError('Upload failed. Please try again.');
    } finally {
      setUploadingSlot(null);
    }
  };

  return (
    <ObStepLayout
      step={4}
      title="Upload documents"
      subtitle="Verify your identity & vehicle"
      onBack={() => nav.goBack()}
      headerRight={
        <View style={styles.progressPill}>
          <AppText style={styles.progressText}>
            {count} / {DOC_LIST.length}
          </AppText>
        </View>
      }
      footer={
        <PrimaryButton
          label={allDone ? 'Continue' : 'Upload all documents to continue'}
          onPress={() => nav.navigate('ObTraining')}
          disabled={!allDone || !!uploadingSlot}
        />
      }>
      {syncing ? (
        <ActivityIndicator color={colors.primary} style={styles.loader} size="large" />
      ) : (
        <View style={styles.list}>
          {!!error && <AppText style={styles.error}>{error}</AppText>}

          {DOC_LIST.map(d => {
            const status = docStatus[d.code] || (state.obDocs[d.code] ? 'pending' : 'missing');
            const done = isCompleteStatus(status);
            const partial = status === 'partial';
            const twoSided = isTwoSided(d.code);
            const slots: SlotSide[] = twoSided ? ['front', 'back'] : ['file'];

            const cardBorder = done || partial
              ? 'rgba(22,163,74,.25)'
              : status === 'rejected'
                ? 'rgba(220,38,38,.3)'
                : colors.neutralTile;
            const cardBg = done || partial
              ? 'rgba(240,253,244,.8)'
              : status === 'rejected'
                ? 'rgba(254,226,226,.35)'
                : colors.white;
            const iconColor = done
              ? '#16a34a'
              : status === 'rejected'
                ? '#dc2626'
                : colors.primary;
            const iconBg = done
              ? 'rgba(22,163,74,.1)'
              : status === 'rejected'
                ? 'rgba(220,38,38,.1)'
                : colors.primaryTint08;

            return (
              <View key={d.code} style={[styles.card, {borderColor: cardBorder, backgroundColor: cardBg}]}>
                {/* Card header */}
                <View style={styles.cardHead}>
                  <View style={[styles.iconTile, {backgroundColor: iconBg}]}>
                    <DocIcon code={d.code} size={20} color={iconColor} />
                  </View>
                  <View style={styles.headText}>
                    <AppText style={styles.docLabel}>{d.label}</AppText>
                    <AppText style={styles.docSub}>
                      {partial
                        ? !slotUris[slotKey(d.code, 'back')]
                          ? 'Front uploaded · back still needed'
                          : 'Back uploaded · front still needed'
                        : status === 'rejected'
                          ? 'Rejected — please re-upload'
                          : d.sub}
                    </AppText>
                  </View>
                  <StatusChip status={status} />
                </View>

                {/* Upload slots */}
                <View style={[styles.slots, twoSided && styles.slotsRow]}>
                  {slots.map(side => {
                    const key = slotKey(d.code, side);
                    const uri = slotUris[key];
                    const uploading = uploadingSlot === key;
                    const approved = status === 'approved';
                    const sideLabel = side === 'front' ? 'Front side' : side === 'back' ? 'Back side' : 'Photo';

                    return (
                      <Pressable
                        key={key}
                        onPress={() =>
                          uri
                            ? setPreview({uri, title: `${d.label} · ${sideLabel}`})
                            : void onUpload(d.code as KycDocumentType, side)
                        }
                        disabled={(!!uploadingSlot && !uploading) || approved}
                        style={[styles.uploadZone, twoSided && styles.uploadZoneHalf]}>
                        {uri ? (
                          <>
                            <Image source={{uri}} style={styles.uploadThumb} resizeMode="cover" />
                            {uploading ? (
                              <View style={styles.uploadOverlay}>
                                <ActivityIndicator color={colors.white} size="small" />
                              </View>
                            ) : null}
                            {!approved ? (
                              <Pressable
                                onPress={() => void onUpload(d.code as KycDocumentType, side)}
                                disabled={!!uploadingSlot}
                                style={styles.reuploadBtn}>
                                <AppText style={styles.reuploadText}>
                                  {status === 'rejected' ? 'Re-upload' : 'Replace'}
                                </AppText>
                              </Pressable>
                            ) : null}
                          </>
                        ) : (
                          <View style={styles.emptyZone}>
                            {uploading ? (
                              <ActivityIndicator color={colors.primary} size="small" />
                            ) : (
                              <>
                                <CameraIcon size={22} color={colors.textFaint} />
                                <AppText style={styles.emptyLabel}>{sideLabel}</AppText>
                                <AppText style={styles.emptyHint}>Tap to upload</AppText>
                              </>
                            )}
                          </View>
                        )}
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            );
          })}
        </View>
      )}

      <Modal
        visible={!!preview}
        transparent
        animationType="fade"
        onRequestClose={() => setPreview(null)}>
        <SafeAreaView style={styles.previewRoot} edges={['top', 'bottom']}>
          <Pressable style={[styles.previewClose, {top: insets.top + 12}]} onPress={() => setPreview(null)} hitSlop={8}>
            <AppText style={styles.previewCloseText}>Close</AppText>
          </Pressable>
          {preview ? (
            <Image source={{uri: preview.uri}} style={styles.previewImage} resizeMode="contain" />
          ) : null}
          {preview ? (
            <AppText style={styles.previewTitle}>{preview.title}</AppText>
          ) : null}
        </SafeAreaView>
      </Modal>
    </ObStepLayout>
  );
}

const styles = StyleSheet.create({
  loader: {marginTop: 32},
  list: {gap: 12},
  error: {fontWeight: '600', fontSize: 12, color: colors.danger, marginBottom: 4},

  progressPill: {
    backgroundColor: colors.primaryTint08,
    borderRadius: 999,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  progressText: {fontWeight: '800', fontSize: 13, color: colors.primary},

  card: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    paddingBottom: 10,
  },
  iconTile: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headText: {flex: 1},
  docLabel: {fontWeight: '700', fontSize: 14, color: colors.ink},
  docSub: {fontWeight: '400', fontSize: 11, color: colors.textMuted, marginTop: 2},

  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 999,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  chipApproved: {backgroundColor: 'rgba(22,163,74,.12)'},
  chipPending: {backgroundColor: 'rgba(245,158,11,.12)'},
  chipRejected: {backgroundColor: 'rgba(220,38,38,.1)'},
  chipPartial: {backgroundColor: 'rgba(3,105,161,.1)'},
  chipText: {fontWeight: '700', fontSize: 10},

  slots: {
    paddingHorizontal: 14,
    paddingBottom: 14,
    gap: 10,
  },
  slotsRow: {
    flexDirection: 'row',
    gap: 10,
  },

  uploadZone: {
    height: 110,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: colors.fieldBg2,
  },
  uploadZoneHalf: {flex: 1},
  uploadThumb: {width: '100%', height: '100%'},
  uploadOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(7,17,35,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reuploadBtn: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(7,17,35,0.55)',
    borderRadius: 999,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  reuploadText: {fontWeight: '700', fontSize: 11, color: colors.white},

  emptyZone: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.neutralTile,
    borderRadius: 10,
  },
  emptyLabel: {fontWeight: '600', fontSize: 12, color: colors.ink},
  emptyHint: {fontWeight: '400', fontSize: 11, color: colors.textFaint},

  previewRoot: {
    flex: 1,
    backgroundColor: colors.black,
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 48,
  },
  previewClose: {
    position: 'absolute',
    right: 20,
    zIndex: 2,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  previewCloseText: {fontWeight: '700', fontSize: 13, color: colors.white},
  previewImage: {width: '100%', height: '78%'},
  previewTitle: {
    marginTop: 12,
    textAlign: 'center',
    fontWeight: '600',
    fontSize: 13,
    color: colors.white,
  },
});
