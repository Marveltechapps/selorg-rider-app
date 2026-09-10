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
import {SafeAreaView} from 'react-native-safe-area-context';
import {ObStepLayout} from './ObStepLayout';
import {AppText} from '../../components/common/AppText';
import {EmojiIcon} from '../../components/common/EmojiIcon';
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
import {colors, radius} from '../../theme';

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

function mapServerStatus(
  raw: string | undefined,
  partial: boolean,
): DocUiStatus {
  const s = (raw || 'missing').toLowerCase();
  if (s === 'approved' || s === 'verified') {
    return 'approved';
  }
  if (s === 'pending') {
    return 'pending';
  }
  if (s === 'rejected') {
    return 'rejected';
  }
  if (partial) {
    return 'partial';
  }
  return 'missing';
}

function findDocRow(
  docs: DocumentDto[],
  code: string,
  side: SlotSide,
): DocumentDto | undefined {
  const rows = docs.filter(d => d.type.toLowerCase() === code);
  if (side === 'file') {
    return rows[0];
  }
  return (
    rows.find(d => d.side === side) ||
    (side === 'front' ? rows.find(d => !d.side) : undefined)
  );
}

function slotActionLabel(
  hasFile: boolean,
  status: DocUiStatus,
  approved: boolean,
): string {
  if (approved) {
    return 'Uploaded';
  }
  if (status === 'rejected') {
    return 'Re-upload';
  }
  return hasFile ? 'Replace' : 'Upload';
}

export function ObKycScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const [syncing, setSyncing] = useState(true);
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);
  const [docStatus, setDocStatus] = useState<Record<string, DocUiStatus>>({});
  const [slotUris, setSlotUris] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<{
    uri: string;
    title: string;
  } | null>(null);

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
          if (row?.url) {
            nextUris[slotKey(d.code, side)] = row.url;
          }
        }
      } else {
        const row = findDocRow(uploaded, d.code, 'file');
        if (row?.url) {
          nextUris[slotKey(d.code, 'file')] = row.url;
        }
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
        if (
          nextStatus[d.code] === 'missing' ||
          nextStatus[d.code] === 'partial'
        ) {
          nextStatus[d.code] = 'pending';
        }
      }
    }

    setSlotUris(nextUris);
    setDocStatus(nextStatus);
    actions.setObDocs(nextDone);
    setSyncing(false);

    if (!stateResult.ok && stateResult.error) {
      setError(stateResult.error);
    } else if (!docsResult.ok && docsResult.error) {
      setError(docsResult.error);
    }
  }, [actions]);

  useFocusEffect(
    useCallback(() => {
      setSyncing(true);
      void syncFromServer();
    }, [syncFromServer]),
  );

  const onUpload = async (code: KycDocumentType, side: SlotSide) => {
    if (uploadingSlot) {
      return;
    }

    const label = DOC_LIST.find(d => d.code === code)?.label || 'document';
    const sideHint =
      side === 'front' ? ' (front)' : side === 'back' ? ' (back)' : '';
    const picked = await pickDocumentImage(`Upload ${label}${sideHint}`);
    if (!picked) {
      return;
    }

    const key = slotKey(code, side);
    const previousUri = slotUris[key];
    setUploadingSlot(key);
    setError('');
    setSlotUris(prev => ({...prev, [key]: picked.uri}));

    const restorePrevious = () => {
      setSlotUris(prev => {
        const next = {...prev};
        if (previousUri) {
          next[key] = previousUri;
        } else {
          delete next[key];
        }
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

  const openPreview = (uri: string, title: string) => {
    setPreview({uri, title});
  };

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
          disabled={!allDone || !!uploadingSlot}
        />
      }>
      {syncing ? (
        <ActivityIndicator
          color={colors.primary}
          style={styles.loader}
          size="large"
        />
      ) : (
        <View style={styles.list}>
          {!!error && <AppText style={styles.error}>{error}</AppText>}
          {DOC_LIST.map(d => {
            const status =
              docStatus[d.code] ||
              (state.obDocs[d.code] ? 'pending' : 'missing');
            const done = isCompleteStatus(status);
            const partial = status === 'partial';
            const twoSided = isTwoSided(d.code);
            const slots: SlotSide[] = twoSided ? ['front', 'back'] : ['file'];

            return (
              <View
                key={d.code}
                style={[
                  styles.card,
                  {
                    borderColor:
                      done || partial
                        ? 'rgba(35,114,39,.3)'
                        : status === 'rejected'
                          ? 'rgba(220,38,38,.35)'
                          : colors.neutralTile,
                    backgroundColor:
                      done || partial
                        ? colors.primaryTint06
                        : status === 'rejected'
                          ? 'rgba(254,226,226,.45)'
                          : colors.white,
                  },
                ]}>
                <View style={styles.cardHead}>
                  <EmojiIcon
                    glyph={d.icon}
                    size={17}
                    tile={{size: 38, radius: 11, bg: colors.primaryTint08}}
                  />
                  <View style={styles.text}>
                    <AppText style={styles.label}>{d.label}</AppText>
                    <AppText style={styles.sub}>
                      {partial
                        ? !slotUris[slotKey(d.code, 'back')]
                          ? 'Front uploaded · back still needed'
                          : 'Back uploaded · front still needed'
                        : status === 'rejected'
                          ? 'Rejected — please re-upload'
                          : d.sub}
                    </AppText>
                  </View>
                </View>

                <View style={styles.slots}>
                  {slots.map(side => {
                    const key = slotKey(d.code, side);
                    const uri = slotUris[key];
                    const uploading = uploadingSlot === key;
                    const approved = status === 'approved';
                    const sideLabel =
                      side === 'front'
                        ? 'Front'
                        : side === 'back'
                          ? 'Back'
                          : 'Photo';

                    return (
                      <View key={key} style={styles.slot}>
                        <Pressable
                          onPress={() =>
                            uri
                              ? openPreview(uri, `${d.label} · ${sideLabel}`)
                              : void onUpload(d.code as KycDocumentType, side)
                          }
                          disabled={!!uploadingSlot && !uploading}
                          style={styles.thumbWrap}>
                          {uri ? (
                            <Image
                              source={{uri}}
                              style={styles.thumb}
                              resizeMode="cover"
                            />
                          ) : (
                            <View style={styles.thumbEmpty}>
                              <AppText style={styles.plus}>+</AppText>
                            </View>
                          )}
                          {uploading ? (
                            <View style={styles.thumbOverlay}>
                              <ActivityIndicator
                                color={colors.white}
                                size="small"
                              />
                            </View>
                          ) : null}
                        </Pressable>

                        <View style={styles.slotMeta}>
                          <AppText style={styles.sideLabel}>{sideLabel}</AppText>
                          <View style={styles.slotActions}>
                            {uri ? (
                              <Pressable
                                onPress={() =>
                                  openPreview(uri, `${d.label} · ${sideLabel}`)
                                }
                                hitSlop={6}
                                style={styles.previewBtn}>
                                <AppText style={styles.previewText}>
                                  Preview
                                </AppText>
                              </Pressable>
                            ) : null}
                            <Pressable
                              onPress={() =>
                                void onUpload(d.code as KycDocumentType, side)
                              }
                              disabled={!!uploadingSlot || approved}
                              style={[
                                styles.badge,
                                {
                                  backgroundColor: uri
                                    ? colors.primaryTint12
                                    : colors.primary,
                                  opacity:
                                    (uploadingSlot && !uploading) || approved
                                      ? 0.55
                                      : 1,
                                },
                              ]}>
                              {uploading ? (
                                <ActivityIndicator
                                  color={uri ? colors.primary : colors.white}
                                  size="small"
                                />
                              ) : (
                                <AppText
                                  style={[
                                    styles.badgeText,
                                    {
                                      color: uri
                                        ? colors.primary
                                        : colors.white,
                                    },
                                  ]}>
                                  {slotActionLabel(!!uri, status, approved)}
                                </AppText>
                              )}
                            </Pressable>
                          </View>
                        </View>
                      </View>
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
          <Pressable
            style={styles.previewClose}
            onPress={() => setPreview(null)}
            hitSlop={8}>
            <AppText style={styles.previewCloseText}>Close</AppText>
          </Pressable>
          {preview ? (
            <Image
              source={{uri: preview.uri}}
              style={styles.previewImage}
              resizeMode="contain"
            />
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
  count: {fontWeight: '800', fontSize: 15, color: colors.primary},
  loader: {marginTop: 32},
  list: {gap: 10},
  error: {
    fontWeight: '600',
    fontSize: 12,
    color: colors.danger,
    marginBottom: 4,
  },
  card: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  text: {flex: 1},
  label: {fontWeight: '700', fontSize: 13, color: colors.ink},
  sub: {fontWeight: '400', fontSize: 11, color: colors.textMuted},
  slots: {gap: 10},
  slot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  thumbWrap: {
    width: 72,
    height: 52,
    borderRadius: radius.sm,
    overflow: 'hidden',
    backgroundColor: colors.fieldBg2,
  },
  thumb: {width: '100%', height: '100%'},
  thumbEmpty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.neutralTile,
    borderRadius: radius.sm,
  },
  plus: {fontWeight: '700', fontSize: 18, color: colors.textFaint},
  thumbOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(7,17,35,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotMeta: {flex: 1, gap: 6},
  sideLabel: {fontWeight: '700', fontSize: 12, color: colors.ink},
  slotActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  previewBtn: {
    borderRadius: 999,
    paddingVertical: 5,
    paddingHorizontal: 11,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    backgroundColor: colors.white,
  },
  previewText: {fontWeight: '700', fontSize: 11, color: colors.primary},
  badge: {
    borderRadius: 999,
    paddingVertical: 5,
    paddingHorizontal: 11,
    minWidth: 78,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {fontWeight: '700', fontSize: 11},
  previewRoot: {
    flex: 1,
    backgroundColor: colors.black,
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 48,
  },
  previewClose: {
    position: 'absolute',
    top: 12,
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
