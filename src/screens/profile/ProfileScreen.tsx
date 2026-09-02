import React from 'react';
import {Pressable, ScrollView, StatusBar, StyleSheet, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {AppText} from '../../components/common/AppText';
import {EmojiIcon} from '../../components/common/EmojiIcon';
import {GradientView} from '../../components/common/GradientView';
import {StatTile} from '../../components/cards/StatTile';
import {OutlineButton} from '../../components/buttons/OutlineButton';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {resetTo} from '../../navigation/navigationRef';
import {useRider} from '../../store/RiderContext';
import {selectBulk} from '../../store/selectors';
import {colors, radius, shadow} from '../../theme';
import type {RootStackParamList} from '../../types/navigation';

interface MenuItem {
  icon: string;
  bg: string;
  label: string;
  sub: string;
  route: keyof RootStackParamList;
}

export function ProfileScreen() {
  const nav = useAppNavigation();
  const insets = useSafeAreaInsets();
  const {state, actions} = useRider();
  const bulk = selectBulk(state);
  const isBulk = bulk.deliveryMode === 'bulk';

  const groups: {title: string; items: MenuItem[]}[] = [
    {
      title: 'Account',
      items: [
        {
          icon: '📄',
          bg: colors.primaryTint,
          label: 'Documents & KYC',
          sub: 'All documents verified',
          route: 'Docs',
        },
        {
          icon: '🗓',
          bg: colors.infoBg,
          label: 'My Shifts',
          sub: 'Manage upcoming slots',
          route: 'Shifts',
        },
        {
          icon: '💵',
          bg: colors.warnBg,
          label: 'Floating Cash & Deposits',
          sub: `Cash in hand ₹${state.floatingCash}`,
          route: 'FloatCash',
        },
      ],
    },
    {
      title: 'Support & Settings',
      items: [
        {
          icon: '🎧',
          bg: colors.purpleChipBg,
          label: 'Help & Support',
          sub: 'Chat with our team',
          route: 'Support',
        },
        {
          icon: '⚙️',
          bg: '#F1F3F5',
          label: 'Settings',
          sub: 'Notifications, language, privacy',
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
            <AppText style={styles.headerTitle}>Profile</AppText>
            <Pressable
              onPress={() => {
                actions.setPrev('profile');
                nav.navigate('Settings');
              }}
              style={styles.gearBtn}>
              <AppText style={styles.gear}>⚙️</AppText>
            </Pressable>
          </View>
          <View style={styles.identity}>
            <View style={styles.avatar}>
              <AppText style={styles.avatarText}>
                {(state.epName || 'A').trim().charAt(0).toUpperCase()}
              </AppText>
            </View>
            <View style={styles.identityText}>
              <AppText style={styles.name}>{state.epName}</AppText>
              <AppText style={styles.email} numberOfLines={1}>
                {state.epEmail}
              </AppText>
              <View style={styles.ratingPill}>
                <AppText style={styles.ratingText}>
                  ★ 4.9 · Verified Rider
                </AppText>
              </View>
            </View>
          </View>
        </GradientView>

        <View style={styles.content}>
          <View style={styles.tiles}>
            <StatTile value="1,284" label="Total trips" />
            <StatTile value="98%" label="On-time" />
            <StatTile
              value={`₹${state.floatingCash.toLocaleString('en-IN')}`}
              label="Float cash"
              valueColor={colors.primary}
            />
          </View>

          <AppText style={styles.groupTitle}>Vehicle & Mode</AppText>
          <View style={styles.vehicleCard}>
            <EmojiIcon
              glyph={isBulk ? '🛺' : '🏍'}
              size={19}
              tile={{size: 42, radius: 12, bg: colors.bulkTint}}
            />
            <View style={styles.vehicleText}>
              <AppText style={styles.vehicleLine}>
                {bulk.vehicleLabel} · {state.epVehicle}
              </AppText>
              <AppText
                style={[
                  styles.modeLine,
                  {color: isBulk ? colors.bulk : colors.primary},
                ]}>
                {isBulk ? 'Bulk Delivery' : 'Standard Delivery'}
              </AppText>
            </View>
            <Pressable onPress={actions.toggleVehicleMode}>
              <AppText style={styles.switchDemo}>Switch (demo)</AppText>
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
                    <EmojiIcon
                      glyph={m.icon}
                      size={16}
                      tile={{size: 38, radius: 11, bg: m.bg}}
                    />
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
            label="⏻ Log out"
            tone="danger"
            onPress={() => {
              actions.logout();
              resetTo('AuthLanding');
            }}
            style={styles.logout}
          />
          <AppText style={styles.version}>Selorg Rider · v1.0.0</AppText>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: colors.screen},
  scroll: {paddingBottom: 24},
  // paddingTop is applied inline (safe-area inset + 24) so the gradient runs
  // behind the status bar instead of leaving a white band above it.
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
  gear: {fontSize: 16},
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
  ratingPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 999,
    paddingVertical: 3,
    paddingHorizontal: 10,
    marginTop: 7,
  },
  ratingText: {fontWeight: '700', fontSize: 10, color: colors.white},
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
  switchDemo: {fontWeight: '700', fontSize: 11, color: colors.primary},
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
