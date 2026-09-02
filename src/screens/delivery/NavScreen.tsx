import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {AppText} from '../../components/common/AppText';
import {MapPlaceholder} from '../../components/feedback/MapPlaceholder';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {OutlineButton} from '../../components/buttons/OutlineButton';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {activeOrder} from '../../store/selectors';
import {colors} from '../../theme';

export function NavScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const a = activeOrder(state);

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <View style={styles.flex}>
        <MapPlaceholder direction="toCustomer" accent={colors.primary}>
          <Pressable
            onPress={() => nav.navigate('Main', {screen: 'Orders'})}
            style={styles.backBtn}>
            <AppText style={styles.backGlyph}>‹</AppText>
          </Pressable>
          <View style={styles.statusPill}>
            <AppText style={styles.statusPillText}>Out for delivery</AppText>
          </View>
          <View style={styles.floatCard}>
            <View style={styles.floatTop}>
              <View style={styles.floatIcon}>
                <AppText style={styles.floatEmoji}>📍</AppText>
              </View>
              <View style={styles.floatText}>
                <AppText style={styles.floatTitle}>{a.deliver}</AppText>
                <AppText style={styles.floatSub}>
                  {a.distance} · ~9 min to customer
                </AppText>
              </View>
            </View>
            <View style={styles.callRow}>
              <View style={styles.callBtn}>
                <AppText style={styles.callBtnText}>📞 Call</AppText>
              </View>
              <View style={styles.callBtn}>
                <AppText style={styles.callBtnText}>💬 Chat</AppText>
              </View>
            </View>
          </View>
        </MapPlaceholder>

        <View style={styles.footer}>
          <PrimaryButton
            label="I've Reached the Customer"
            onPress={() => {
              actions.setFlow('photo');
              nav.navigate('Photo');
            }}
          />
          <OutlineButton
            label="Cancel order"
            tone="danger"
            height={46}
            borderRadius={999}
            onPress={actions.openCancel}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: colors.white},
  flex: {flex: 1},
  backBtn: {
    position: 'absolute',
    top: 14,
    left: 14,
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
    elevation: 4,
  },
  backGlyph: {fontWeight: '700', fontSize: 20, color: colors.textSecondary},
  statusPill: {
    position: 'absolute',
    top: 14,
    right: 14,
    backgroundColor: colors.primary,
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 14,
    zIndex: 2,
  },
  statusPillText: {fontWeight: '700', fontSize: 12, color: colors.white},
  floatCard: {
    position: 'absolute',
    bottom: 14,
    left: 14,
    right: 14,
    backgroundColor: colors.white,
    borderRadius: 14,
    padding: 14,
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 20,
    shadowOffset: {width: 0, height: 8},
  },
  floatTop: {flexDirection: 'row', alignItems: 'center', gap: 12},
  floatIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.infoBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatEmoji: {fontSize: 18},
  floatText: {flex: 1},
  floatTitle: {fontWeight: '700', fontSize: 14, color: colors.ink},
  floatSub: {fontWeight: '400', fontSize: 12, color: colors.textMuted},
  callRow: {flexDirection: 'row', gap: 10, marginTop: 12},
  callBtn: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    backgroundColor: colors.screen,
    borderWidth: 1,
    borderColor: colors.neutralTile,
    alignItems: 'center',
    justifyContent: 'center',
  },
  callBtnText: {fontWeight: '700', fontSize: 13, color: colors.primary},
  footer: {
    padding: 16,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    gap: 10,
  },
});
