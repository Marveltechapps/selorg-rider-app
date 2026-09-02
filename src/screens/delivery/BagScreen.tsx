import React from 'react';
import {Pressable, ScrollView, StyleSheet, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {AppText} from '../../components/common/AppText';
import {Checkbox} from '../../components/inputs/Checkbox';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {
  activeOrder,
  allItemsChecked,
  checkedCount,
} from '../../store/selectors';
import {ORDER_ITEMS} from '../../mock';
import {colors} from '../../theme';

export function BagScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const a = activeOrder(state);
  const done = checkedCount(state);
  const allDone = allItemsChecked(state);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => nav.navigate('Main', {screen: 'Orders'})}
          hitSlop={10}>
          <AppText style={styles.back}>‹</AppText>
        </Pressable>
        <View>
          <AppText style={styles.title}>Verify & Collect</AppText>
          <AppText style={styles.sub}>
            {a.num} · {a.bay}
          </AppText>
        </View>
      </View>

      <ScrollView style={styles.flex} contentContainerStyle={styles.body}>
        <View style={styles.bagBanner}>
          <View style={styles.bagIcon}>
            <AppText style={styles.bagEmoji}>🛍</AppText>
          </View>
          <View style={styles.bagText}>
            <AppText style={styles.bagTitle}>Bag SG-{a.raw}-A</AppText>
            <AppText style={styles.bagSub}>
              Check each item before confirming
            </AppText>
          </View>
          <AppText style={styles.count}>
            {done}/{ORDER_ITEMS.length}
          </AppText>
        </View>

        <View style={styles.list}>
          {ORDER_ITEMS.map((it, i) => {
            const checked = !!state.checked[i];
            return (
              <Pressable
                key={it.name}
                onPress={() => actions.toggleItem(i)}
                style={[
                  styles.row,
                  {
                    borderColor: checked
                      ? 'rgba(35,114,39,.3)'
                      : colors.neutralTile,
                    backgroundColor: checked
                      ? colors.primaryTint06
                      : colors.white,
                  },
                ]}>
                <Checkbox
                  checked={checked}
                  onToggle={() => actions.toggleItem(i)}
                  boxOnly
                />
                <View style={styles.rowText}>
                  <AppText style={styles.itemName}>{it.name}</AppText>
                  <AppText style={styles.itemQty}>{it.qty}</AppText>
                </View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <PrimaryButton
          label={allDone ? 'Confirm Pickup' : 'Check all items to continue'}
          onPress={() => {
            actions.setFlow('nav');
            nav.navigate('Nav');
          }}
          disabled={!allDone}
        />
      </View>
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
  back: {fontWeight: '700', fontSize: 22, color: colors.textSecondary},
  title: {fontWeight: '800', fontSize: 18, color: colors.ink},
  sub: {fontWeight: '400', fontSize: 12, color: colors.textMuted},
  body: {padding: 16},
  bagBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.primaryTint06,
    borderWidth: 1,
    borderColor: 'rgba(35,114,39,.16)',
    borderRadius: 12,
    padding: 14,
  },
  bagIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bagEmoji: {fontSize: 18},
  bagText: {flex: 1},
  bagTitle: {fontWeight: '700', fontSize: 14, color: colors.ink},
  bagSub: {fontWeight: '400', fontSize: 12, color: colors.textMuted},
  count: {fontWeight: '800', fontSize: 15, color: colors.primary},
  list: {gap: 10, marginTop: 16},
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: 12,
    borderWidth: 1,
  },
  rowText: {flex: 1},
  itemName: {fontWeight: '700', fontSize: 13, color: colors.ink},
  itemQty: {fontWeight: '400', fontSize: 11, color: colors.textMuted},
  footer: {padding: 16, borderTopWidth: 1, borderTopColor: colors.divider},
});
