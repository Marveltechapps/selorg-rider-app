import React, {useEffect, useRef, useState} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {AppText} from '../common/AppText';
import {StatusBadge} from '../feedback/StatusBadge';
import {formatCountdown, orderDeliveryDeadline, placedAtTime} from '../../utils/orderTime';
import {colors, radius, shadow} from '../../theme';

interface ActiveOrderCardProps {
  statusLabel: string;
  num: string;
  deliver: string;
  meta: string;
  onPress: () => void;
  /**
   * False for the rider's other held orders. They render muted with a "switch"
   * call to action, so the one they are actually working on stands out.
   */
  isActive?: boolean;
  ctaLabel?: string;
  acceptedAt?: string | null;
  deliveryDeadlineAt?: string | null;
  riderStage?: string | null;
  onCancel?: () => void;
  onExpired?: () => void;
}

/** Orders → "Active Order" resume card. */
export function ActiveOrderCard({
  statusLabel,
  num,
  deliver,
  meta,
  onPress,
  isActive = true,
  ctaLabel,
  acceptedAt,
  deliveryDeadlineAt,
  riderStage,
  onCancel,
  onExpired,
}: ActiveOrderCardProps) {
  const deadline = orderDeliveryDeadline({riderStage, acceptedAt, deliveryDeadlineAt});
  const [now, setNow] = useState(() => Date.now());
  const expiredRef = useRef(false);
  const onExpiredRef = useRef(onExpired);
  onExpiredRef.current = onExpired;

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (deadline == null || deadline > now || expiredRef.current) {
      return;
    }
    expiredRef.current = true;
    onExpiredRef.current?.();
  }, [deadline, now]);

  const acceptedLabel = placedAtTime(acceptedAt);
  const remaining = formatCountdown(deadline, now);

  return (
    <View
      style={[
        styles.card,
        isActive ? shadow('md') : styles.cardInactive,
      ]}>
      <Pressable onPress={onPress} style={({pressed}) => pressed && {opacity: 0.94}}>
        <View style={styles.top}>
          <StatusBadge label={statusLabel} pulse />
          <AppText style={styles.num}>{num}</AppText>
        </View>
        <AppText style={styles.deliver}>{deliver}</AppText>
        <AppText style={styles.meta}>{meta}</AppText>
        {!!acceptedLabel && (
          <AppText style={styles.clock}>Accepted {acceptedLabel}</AppText>
        )}
        {!!remaining && (
          <AppText style={styles.clock}>
            Time left {remaining}
          </AppText>
        )}
        <View style={[styles.bar, !isActive && styles.barInactive]}>
          <AppText style={[styles.barText, !isActive && styles.barTextInactive]}>
            {ctaLabel ?? 'Continue Delivery →'}
          </AppText>
        </View>
      </Pressable>
      {!!onCancel && (
        <Pressable
          onPress={onCancel}
          accessibilityRole="button"
          style={({pressed}) => [styles.cancel, pressed && {opacity: 0.7}]}>
          <AppText style={styles.cancelText}>Cancel order</AppText>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  cardInactive: {
    borderColor: colors.borderStrong,
    borderWidth: 1,
  },
  barInactive: {
    backgroundColor: colors.fieldBg2,
  },
  barTextInactive: {
    color: colors.textSecondary,
  },
  card: {
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: radius.md,
    padding: 15,
  },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  num: {fontWeight: '600', fontSize: 12, color: colors.slate},
  deliver: {fontWeight: '700', fontSize: 14, color: colors.ink, marginTop: 12},
  meta: {
    fontWeight: '400',
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  clock: {
    fontWeight: '600',
    fontSize: 12,
    color: colors.ink,
    marginTop: 6,
  },
  bar: {
    marginTop: 13,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  barText: {fontWeight: '700', fontSize: 14, color: colors.onPrimaryFill},
  cancel: {
    marginTop: 10,
    height: 40,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.dangerBorder,
    backgroundColor: colors.dangerBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {fontWeight: '700', fontSize: 14, color: colors.danger},
});
