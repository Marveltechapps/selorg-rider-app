import React, {useCallback, useState} from 'react';
import {ActivityIndicator, Image, Pressable, ScrollView, StatusBar, StyleSheet, View} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {AppText} from '../../components/common/AppText';
import {
  GearIcon,
  DocumentIcon,
  MoneyIcon,
  WalletIcon,
  BellIcon,
  HeadphonesIcon,
  MotorbikeIcon,
  AutoRickshawIcon,
  ClockSmallIcon,
} from '../../components/common/Icons';
import {GradientView} from '../../components/common/GradientView';
import {StatTile} from '../../components/cards/StatTile';
import {OutlineButton} from '../../components/buttons/OutlineButton';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {selectBulk} from '../../store/selectors';
import {profileApi} from '../../services/api';
import {riderApi} from '../../services/api/riderApi';
import {pickDocumentImage} from '../../services/media/pickDocumentImage';
import {environment} from '../../config/environment';
import {colors, radius, shadow} from '../../theme';
import {useT} from '../../i18n';
import type {RootStackParamList} from '../../types/navigation';

interface MenuItem {
  icon: React.ReactNode;
  bg: string;
  label: string;
  sub: string;
  route: keyof RootStackParamList;
}

export function ProfileScreen() {
  const nav = useAppNavigation();
  const insets = useSafeAreaInsets();
  const {state, actions} = useRider();
  const t = useT();
  const bulk = selectBulk(state);
  const isBulk = bulk.deliveryMode === 'bulk';
  const [trips, setTrips] = useState('—');
  const [onTime, setOnTime] = useState('—');
  const [rating, setRating] = useState('—');
  const [acceptanceRate, setAcceptanceRate] = useState<string | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [kycVerified, setKycVerified] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [uniqueId, setUniqueId] = useState('');

  const loadProfile = useCallback(async () => {
    const [result, dashRes] = await Promise.all([
      profileApi.getProfile(),
      riderApi.getDashboardToday(),
    ]);
    if (result.ok && result.data) {
      const p = result.data;
      actions.patch({
        epName: p.name || '',
        epEmail: p.email || '',
        epVehicle:
          p.vehicle?.registrationNumber ||
          p.vehicle?.label ||
          '',
        floatingCash: p.floatCash ?? 0,
      });
      setPhotoUrl(p.photoUrl || null);
      setUniqueId(p.uniqueId || '');
      setKycVerified(!!p.kycVerified);
      if (p.stats?.totalTrips != null) {
        setTrips(p.stats.totalTrips.toLocaleString('en-IN'));
      }
      if (p.stats?.onTimePercent != null) {
        setOnTime(`${p.stats.onTimePercent}%`);
      }
      if (p.stats?.rating != null) {
        setRating(String(p.stats.rating));
      }
    }
    if (dashRes.ok && dashRes.data?.acceptanceRate != null) {
      setAcceptanceRate(`${dashRes.data.acceptanceRate}%`);
    }
  }, [actions]);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [loadProfile]),
  );

  const groups: {title: string; items: MenuItem[]}[] = [
    {
      title: t('profile.account'),
      items: [
        {
          icon: <DocumentIcon size={16} color={colors.primary} />,
          bg: colors.primaryTint,
          label: t('profile.docs'),
          sub: t('profile.docsSub'),
          route: 'Docs',
        },
        {
          icon: <MoneyIcon size={16} color={colors.warn} />,
          bg: colors.warnBg,
          label: t('profile.float'),
          sub: t('profile.floatSub', {amount: state.floatingCash}),
          route: 'FloatCash',
        },
        {
          icon: <WalletIcon size={16} color={colors.primary} />,
          bg: colors.primaryTint,
          label: t('profile.wallet'),
          sub: t('profile.walletSub'),
          route: 'Wallet',
        },
        {
          icon: <ClockSmallIcon size={16} color={colors.info} />,
          bg: colors.infoBg,
          label: t('profile.shifts'),
          sub: t('profile.shiftsSub'),
          route: 'Shifts',
        },
      ],
    },
    {
      title: t('profile.supportSettings'),
      items: [
        {
          icon: <BellIcon size={16} color={colors.info} />,
          bg: colors.infoBg,
          label: t('profile.notifications'),
          sub: t('profile.notificationsSub'),
          route: 'Notifications',
        },
        {
          icon: <HeadphonesIcon size={16} color={colors.primary} />,
          bg: colors.purpleChipBg,
          label: t('profile.support'),
          sub: t('profile.supportSub'),
          route: 'Support',
        },
        {
          icon: <GearIcon size={16} color={colors.textFaint} />,
          bg: '#F1F3F5',
          label: t('profile.settings'),
          sub: t('profile.settingsSub'),
          route: 'Settings',
        },
      ],
    },
  ];

  return (
    <View style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor={colors.primary} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}>
        <GradientView
          colors={[colors.primary, colors.primaryDark]}
          angle={150}
          style={[styles.header, {paddingTop: insets.top + 24}]}>
          <View style={styles.headerTop}>
            <AppText style={styles.headerTitle}>{t('profile.title')}</AppText>
            <Pressable
              onPress={() => {
                actions.setPrev('profile');
                nav.navigate('Settings');
              }}
              style={styles.gearBtn}>
              <GearIcon size={16} color="rgba(255,255,255,0.9)" />
            </Pressable>
          </View>
          <View style={styles.identity}>
            <Pressable
              onPress={async () => {
                if (uploadingPhoto) {
                  return;
                }
                const picked = await pickDocumentImage('Profile photo');
                if (!picked) {
                  return;
                }
                setUploadingPhoto(true);
                setPhotoError('');
                try {
                  const result = await profileApi.uploadAvatar(picked.uri, {
                    fileName: picked.fileName,
                    mimeType: picked.mimeType,
                  });
                  if (result.ok && result.data?.url) {
                    setPhotoUrl(result.data.url);
                  } else {
                    setPhotoError(result.error || 'Could not upload photo');
                  }
                } finally {
                  setUploadingPhoto(false);
                }
              }}
              style={styles.avatar}>
              {photoUrl ? (
                <Image source={{uri: photoUrl}} style={styles.avatarImage} />
              ) : (
                <AppText style={styles.avatarText}>
                  {(state.epName || 'A').trim().charAt(0).toUpperCase()}
                </AppText>
              )}
              {uploadingPhoto && (
                <View style={styles.avatarBusy}>
                  <ActivityIndicator color={colors.white} />
                </View>
              )}
            </Pressable>
            <View style={styles.identityText}>
              <AppText style={styles.name}>{state.epName || '—'}</AppText>
              <AppText style={styles.email} numberOfLines={1}>
                {state.epEmail || '—'}
              </AppText>
              <AppText style={styles.riderId} numberOfLines={1}>
                {uniqueId ? `ID ${uniqueId}` : 'ID —'}
              </AppText>
              <View style={styles.ratingPill}>
                <AppText style={styles.ratingText}>
                  {rating !== '—' ? `★ ${rating}` : '★ —'}
                  {kycVerified ? ' · KYC verified' : ''}
                </AppText>
              </View>
              {!!photoError && (
                <AppText style={styles.photoError}>{photoError}</AppText>
              )}
            </View>
          </View>
        </GradientView>

        <View style={styles.content}>
          <View style={styles.tiles}>
            <StatTile value={trips} label={t('profile.totalTrips')} />
            <StatTile value={onTime} label={t('profile.onTime')} />
            <StatTile value={acceptanceRate ?? '—'} label={t('profile.acceptance')} />
            <StatTile
              value={`₹${state.floatingCash.toLocaleString('en-IN')}`}
              label={t('profile.floatCash')}
              valueColor={colors.primary}
            />
          </View>

          <AppText style={styles.groupTitle}>{t('profile.vehicleMode')}</AppText>
          <View style={styles.vehicleCard}>
            <View style={styles.vehicleIconTile}>
              {isBulk
                ? <AutoRickshawIcon size={19} color={colors.bulk} />
                : <MotorbikeIcon size={19} color={colors.primary} />}
            </View>
            <View style={styles.vehicleText}>
              <AppText style={styles.vehicleLine}>
                {bulk.vehicleLabel} · {state.epVehicle || '—'}
              </AppText>
              <AppText
                style={[
                  styles.modeLine,
                  {color: isBulk ? colors.bulk : colors.primary},
                ]}>
                {isBulk ? t('profile.bulk') : t('profile.standard')}
              </AppText>
            </View>
            <Pressable
              onPress={() => {
                void actions.toggleVehicleMode();
              }}>
              <AppText style={styles.switchMode}>{t('profile.switchMode')}</AppText>
            </Pressable>
          </View>

          {groups.map(g => (
            <View key={g.title}>
              <AppText style={styles.groupTitle}>{g.title}</AppText>
              <View style={styles.menuCard}>
                {g.items.map((m, i) => (
                  <Pressable
                    key={m.label}
                    onPress={() => {
                      actions.setPrev('profile');
                      nav.navigate(m.route as never);
                    }}
                    style={[
                      styles.menuRow,
                      i < g.items.length - 1 && styles.menuRowBorder,
                    ]}>
                    <View style={[styles.menuIconTile, {backgroundColor: m.bg}]}>
                      {m.icon}
                    </View>
                    <View style={styles.menuText}>
                      <AppText style={styles.menuLabel}>{m.label}</AppText>
                      <AppText style={styles.menuSub}>{m.sub}</AppText>
                    </View>
                    <AppText style={styles.chev}>›</AppText>
                  </Pressable>
                ))}
              </View>
            </View>
          ))}

          <OutlineButton
            label={t('profile.logout')}
            tone="danger"
            onPress={() => {
              void actions.logout();
            }}
            style={styles.logout}
          />
          <AppText style={styles.version}>Selorg Rider · {environment.appVersion}</AppText>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: colors.screen},
  scroll: {paddingBottom: 24},
  header: {paddingHorizontal: 20, paddingBottom: 66},
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontWeight: '800',
    fontSize: 20,
    color: colors.white,
    letterSpacing: -0.3,
  },
  gearBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  vehicleIconTile: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: colors.bulkTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuIconTile: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    marginTop: 20,
  },
  avatar: {
    width: 66,
    height: 66,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {width: '100%', height: '100%'},
  avatarBusy: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {fontWeight: '800', fontSize: 26, color: colors.white},
  identityText: {flex: 1, minWidth: 0},
  name: {
    fontWeight: '800',
    fontSize: 19,
    color: colors.white,
    letterSpacing: -0.3,
  },
  email: {
    fontWeight: '400',
    fontSize: 13,
    color: colors.onPrimarySoft,
    marginTop: 2,
  },
  riderId: {
    fontWeight: '800',
    fontSize: 12,
    letterSpacing: 0.4,
    color: colors.white,
    marginTop: 4,
  },
  ratingPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 999,
    paddingVertical: 3,
    paddingHorizontal: 10,
    marginTop: 7,
  },
  ratingText: {fontWeight: '700', fontSize: 10, color: colors.white},
  photoError: {
    fontWeight: '600',
    fontSize: 10,
    color: '#FECACA',
    marginTop: 6,
  },
  content: {paddingHorizontal: 16, marginTop: -42},
  tiles: {flexDirection: 'row', gap: 10},
  groupTitle: {
    fontWeight: '700',
    fontSize: 11,
    color: colors.textFaint,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginTop: 22,
    marginBottom: 10,
    marginHorizontal: 4,
  },
  vehicleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    padding: 16,
    ...shadow('sm'),
  },
  vehicleText: {flex: 1, minWidth: 0},
  vehicleLine: {fontWeight: '700', fontSize: 14, color: colors.ink},
  modeLine: {fontWeight: '600', fontSize: 11, marginTop: 2},
  switchMode: {fontWeight: '700', fontSize: 11, color: colors.primary},
  menuCard: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    overflow: 'hidden',
    ...shadow('sm'),
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  menuRowBorder: {borderBottomWidth: 1, borderBottomColor: colors.divider},
  menuText: {flex: 1, minWidth: 0},
  menuLabel: {fontWeight: '600', fontSize: 14, color: colors.ink},
  menuSub: {
    fontWeight: '400',
    fontSize: 12,
    color: colors.textFaint,
    marginTop: 1,
  },
  chev: {fontWeight: '700', fontSize: 18, color: '#D1D5DB'},
  logout: {marginTop: 22},
  version: {
    textAlign: 'center',
    fontWeight: '400',
    fontSize: 11,
    color: colors.textFaint2,
    marginTop: 14,
  },
});
