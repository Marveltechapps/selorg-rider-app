import React from 'react';
import {Pressable, ScrollView, StyleSheet, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {AppText} from '../../components/common/AppText';
import {Checkbox} from '../../components/inputs/Checkbox';
import {Banner} from '../../components/feedback/Banner';
import {BackArrowIcon, WarningIcon} from '../../components/common/Icons';
import {EmptyState} from '../../components/feedback/EmptyState';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {selectBulk} from '../../store/selectors';
import {colors} from '../../theme';
import {brand} from '../../brand';

export function BulkLoadingScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const b = selectBulk(state);
  const orders = state.bulkOrders ?? [];

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => nav.navigate('BulkOverview')} hitSlop={10}>
          <BackArrowIcon size={20} color={colors.textSecondary} />
        </Pressable>
        <View style={styles.headerText}>
          <AppText style={styles.title}>Load Bulk Orders</AppText>
          <AppText style={styles.sub}>
            {state.bulkHubName ? `${brand.displayName} Darkstore — ${state.bulkHubName}` : `${brand.displayName} Darkstore`}
          </AppText>
        </View>
        <AppText style={styles.counter}>
          {b.loadedCount}/{b.total}
        </AppText>
      </View>

      <ScrollView style={styles.flex} contentContainerStyle={styles.body}>
        {b.total === 0 ? (
          <EmptyState
            title="No active batch"
            subtitle="Return to overview when a batch is assigned."
          />
        ) : (
          <>
            {b.missingCount > 0 && (
              <Banner
                tone="warning"
                icon={<WarningIcon size={14} color={colors.warn} />}
                text={`${b.missingCount} bags not loaded yet — scan each to continue`}
                style={styles.banner}
              />
            )}
            <View style={styles.list}>
              {orders.map(o => {
                const loaded = !!state.bulkLoaded[o.bag];
                return (
                  <Pressable
                    key={o.id || o.bag}
                    onPress={() => actions.toggleBulkBag(o.bag)}
                    style={[
                      styles.row,
                      {
                        borderColor: loaded ? `rgba(${colors.primaryRgb},.3)` : colors.border,
                        backgroundColor: loaded
                          ? colors.primaryTint06
                          : colors.white,
                      },
                    ]}>
                    <Checkbox
                      checked={loaded}
                      onToggle={() => actions.toggleBulkBag(o.bag)}
                      boxOnly
                    />
                    <View style={styles.rowText}>
                      <AppText style={styles.name}>{o.customer}</AppText>
                      <AppText style={styles.meta}>
                        Bag {o.bag} · {o.num}
                      </AppText>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>

      {b.total > 0 && (
        <View style={styles.footer}>
          <PrimaryButton
            label={
              b.allLoaded
                ? 'Start Bulk Delivery'
                : `Load all bags to continue (${b.loadedCount}/${b.total})`
            }
            onPress={async () => {
              const ok = await actions.startBulkDelivery();
              if (ok) {
                nav.navigate('BulkActive');
              }
            }}
            disabled={!b.allLoaded}
          />
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: colors.white},
  flex: {flex: 1},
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
  headerText: {flex: 1},
  title: {fontWeight: '800', fontSize: 18, color: colors.ink},
  sub: {fontWeight: '400', fontSize: 12, color: colors.textMuted},
  counter: {fontWeight: '800', fontSize: 15, color: colors.bulk},
  body: {padding: 16},
  banner: {marginBottom: 14},
  list: {gap: 10},
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: 14,
    borderWidth: 1,
  },
  rowText: {flex: 1},
  name: {fontWeight: '700', fontSize: 13, color: colors.ink},
  meta: {fontWeight: '400', fontSize: 11, color: colors.textFaint},
  footer: {padding: 16, borderTopWidth: 1, borderTopColor: colors.divider},
});
