import React from 'react';
import {Pressable, StatusBar, StyleSheet, View} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import {AppText} from '../../components/common/AppText';
import {GradientView} from '../../components/common/GradientView';
import {PopIn} from '../../components/feedback/PopIn';
import {BackArrowIcon, BigCheckIcon, NoteIcon} from '../../components/common/Icons';
import {PickupDropTimeline} from '../../components/cards/PickupDropTimeline';
import {MiniStat} from '../../components/cards/StatCard';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {activeOrder} from '../../store/selectors';
import {placedAgo, placedAtTime} from '../../utils/orderTime';
import {colors} from '../../theme';

export function AcceptScreen() {
  const nav = useAppNavigation();
  const insets = useSafeAreaInsets();
  const {state, actions} = useRider();
  const a = activeOrder(state);
  const placedTime = placedAtTime(a?.placedAt);
  const placedRelative = placedAgo(a?.placedAt);

  if (!a) {
    return (
      <SafeAreaView style={styles.safe} edges={['bottom']}>
        <View style={[styles.flex, styles.empty]}>
          <AppText style={styles.emptyText}>No active order</AppText>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <StatusBar barStyle="light-content" backgroundColor={colors.primary} />
      <View style={styles.flex}>
        <GradientView
          colors={[colors.primary, colors.primaryDark]}
          angle={135}
          style={[styles.header, {paddingTop: insets.top + 62}]}>
          <Pressable
            onPress={() => nav.navigate('Main', {screen: 'Orders'})}
            style={[styles.backChip, {top: insets.top + 8}]}>
            <BackArrowIcon size={18} color={colors.white} />
          </Pressable>
          <PopIn style={styles.checkTile}>
            <BigCheckIcon size={38} />
          </PopIn>
          <AppText style={styles.title}>Order Accepted!</AppText>
          <AppText style={styles.sub}>
            Head to the darkstore to pick up {a.num}
          </AppText>
        </GradientView>

        <View style={styles.body}>
          <View style={styles.card}>
            <View style={styles.payoutRow}>
              <AppText style={styles.payoutLabel}>Estimated payout</AppText>
              <AppText style={styles.payoutValue}>₹{a.payout}</AppText>
            </View>
            {!!placedTime && (
              <View style={styles.placedRow}>
                <AppText style={styles.placedLabel}>Order placed</AppText>
                <AppText style={styles.placedValue}>
                  {placedTime}
                  {placedRelative ? ` · ${placedRelative}` : ''}
                </AppText>
              </View>
            )}
            <View style={styles.divider} />
            <PickupDropTimeline
              pickup={a.pickup}
              pickupSub={a.bay || 'Waiting for the picker to place the bag'}
              deliver={a.deliver}
              minConnector={30}
            />
          </View>

          <View style={styles.stats}>
            <MiniStat value={a.distance || '—'} label="Distance" />
            <MiniStat value={a.time || '—'} label="Est. time" />
            <MiniStat value={String(a.items)} label="Items" />
          </View>

          {!!a.deliveryNote && (
            <View style={styles.instrBanner}>
              <NoteIcon size={14} color={colors.textSecondary} />
              <View style={styles.instrBody}>
                <AppText style={styles.instrLabel}>Delivery Instructions</AppText>
                <AppText style={styles.instrText}>{a.deliveryNote}</AppText>
              </View>
            </View>
          )}
        </View>

        <View style={styles.footer}>
          <PrimaryButton
            label="Start Navigation to Store →"
            onPress={() => {
              actions.setFlow('travel');
              nav.navigate('Travel');
            }}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: colors.screen},
  flex: {flex: 1},
  empty: {alignItems: 'center', justifyContent: 'center'},
  emptyText: {fontWeight: '600', fontSize: 14, color: colors.textMuted},
  // paddingTop applied inline (safe-area inset + room for the back chip) so
  // the gradient runs behind the status bar rather than leaving a plain band.
  header: {paddingHorizontal: 20, paddingBottom: 30},
  backChip: {
    position: 'absolute',
    left: 14,
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkTile: {
    width: 70,
    height: 70,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  title: {
    fontWeight: '800',
    fontSize: 24,
    color: colors.white,
    marginTop: 16,
    letterSpacing: -0.4,
  },
  sub: {
    fontWeight: '400',
    fontSize: 14,
    color: colors.onPrimarySoft,
    marginTop: 4,
  },
  body: {flex: 1, padding: 16, gap: 14},
  card: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 16,
  },
  payoutRow: {flexDirection: 'row', justifyContent: 'space-between'},
  payoutLabel: {fontWeight: '400', fontSize: 12, color: colors.textMuted},
  payoutValue: {fontWeight: '800', fontSize: 18, color: colors.primary},
  placedRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  placedLabel: {fontWeight: '400', fontSize: 12, color: colors.textMuted},
  placedValue: {fontWeight: '600', fontSize: 12, color: colors.textSecondary},
  divider: {height: 1, backgroundColor: colors.divider, marginVertical: 14},
  stats: {flexDirection: 'row', gap: 11},
  instrBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: colors.warnBg,
    borderRadius: 12,
    padding: 12,
    marginTop: 4,
  },
  instrBody: {flex: 1},
  instrLabel: {fontWeight: '700', fontSize: 11, color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5},
  instrText: {fontWeight: '400', fontSize: 13, color: colors.ink, marginTop: 3, lineHeight: 19},
  footer: {
    padding: 16,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
});
