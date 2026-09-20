import React, {useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Pressable,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {AppText} from '../../components/common/AppText';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {OutlineButton} from '../../components/buttons/OutlineButton';
import {PickupDropTimeline} from '../../components/cards/PickupDropTimeline';
import {useRider} from '../../store/RiderContext';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {orderApi} from '../../services/api/orderApi';
import {orderAlertSound} from '../../services/audio/orderAlertSound';
import {colors} from '../../theme';

const ORDER_TIMEOUT_SEC = 30;

export function IncomingOrderScreen() {
  const insets = useSafeAreaInsets();
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const order = state.incomingOrder;

  const [timeLeft, setTimeLeft] = useState(ORDER_TIMEOUT_SEC);
  const [accepting, setAccepting] = useState(false);
  const [apiError, setApiError] = useState('');
  const [expired, setExpired] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState<string | null>(null);

  const orderIdRef = useRef(order?.orderId ?? '');
  // Prevents the auto-goBack effect from firing when we intentionally navigate away (e.g., Accept).
  const navigatingAwayRef = useRef(false);

  // Reset everything when a new order is queued (after current one is dismissed).
  useEffect(() => {
    if (!order) {
      return;
    }
    if (order.orderId !== orderIdRef.current) {
      orderIdRef.current = order.orderId;
      setTimeLeft(ORDER_TIMEOUT_SEC);
      setAccepting(false);
      setApiError('');
      setExpired(false);
    }
  }, [order?.orderId]);

  // Start sound when order appears; stop when it changes or unmounts.
  useEffect(() => {
    if (!order) {
      return;
    }
    orderAlertSound.start();
    return () => orderAlertSound.stop();
  }, [order?.orderId]);

  // When incomingOrder becomes null and queue is exhausted, go back.
  // Suppressed when we are intentionally navigating away (e.g., to AcceptScreen).
  useEffect(() => {
    if (
      !order &&
      state.incomingOrderQueue.length === 0 &&
      !navigatingAwayRef.current &&
      nav.canGoBack()
    ) {
      nav.goBack();
    }
  }, [order, state.incomingOrderQueue.length]);

  // Countdown timer.
  useEffect(() => {
    if (!order || expired) {
      return;
    }
    if (timeLeft <= 0) {
      setExpired(true);
      orderAlertSound.stop();
      actions.dismissIncomingOrder();
      return;
    }
    const t = setTimeout(() => setTimeLeft(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [timeLeft, order, expired]);

  if (!order) {
    return null;
  }

  const handleAccept = async () => {
    if (accepting) {
      return;
    }
    setAccepting(true);
    setApiError('');
    orderAlertSound.stop();
    try {
      const result = await orderApi.accept(order.orderId);
      if (!result.ok) {
        const msg =
          result.appCode === 'ORDER_ALREADY_ASSIGNED'
            ? 'Another rider accepted this order.'
            : result.error || 'Could not accept order';
        setApiError(msg);
        setAccepting(false);
        orderAlertSound.start();
        return;
      }
      // Set flag so the auto-goBack effect doesn't race with navigate('Accept').
      navigatingAwayRef.current = true;
      actions.acceptOrder(order.orderId);
      actions.dismissIncomingOrder();
      nav.navigate('Accept');
    } catch {
      setApiError('Network error. Please try again.');
      setAccepting(false);
      orderAlertSound.start();
    }
  };

  const REJECT_REASONS = [
    {id: 'too_far', label: 'Too far away'},
    {id: 'busy', label: 'Already on another order'},
    {id: 'vehicle', label: 'Vehicle issue'},
    {id: 'other', label: 'Other'},
  ];

  const handleRejectConfirm = async () => {
    orderAlertSound.stop();
    setRejectOpen(false);
    try {
      await orderApi.cancel(order.orderId, rejectReason || 'rider_rejected');
    } catch {
      // best-effort
    }
    setRejectReason(null);
    actions.dismissIncomingOrder();
  };

  const pct = ((ORDER_TIMEOUT_SEC - timeLeft) / ORDER_TIMEOUT_SEC) * 100;
  const urgentColor =
    timeLeft <= 10 ? colors.danger : timeLeft <= 20 ? '#F59E0B' : colors.primary;

  return (
    <View style={[styles.root, {paddingTop: insets.top + 16}]}>
      <StatusBar barStyle="light-content" backgroundColor="#111827" />

      {/* Timer ring */}
      <View style={styles.timerRow}>
        <View style={styles.timerRing}>
          <View
            style={[
              styles.timerArc,
              {
                borderColor: urgentColor,
                opacity: pct / 100,
              },
            ]}
          />
          <AppText style={[styles.timerText, {color: urgentColor}]}>
            {timeLeft}s
          </AppText>
        </View>
        <View style={styles.timerLabels}>
          <AppText style={styles.kicker}>NEW ORDER</AppText>
          <AppText style={styles.orderNum}>{order.orderNum}</AppText>
          <AppText style={styles.payoutText}>₹{order.payout} payout</AppText>
        </View>
      </View>

      {/* Route card */}
      <View style={styles.card}>
        <PickupDropTimeline
          pickup={order.pickup}
          pickupSub=""
          deliver={order.deliver}
          minConnector={28}
        />
        <View style={styles.metaRow}>
          <MetaChip value={order.distance} label="Distance" />
          <MetaChip value={order.time} label="Est. time" />
          <MetaChip value={String(order.items)} label="Items" />
          {order.paymentMode === 'cod' && (
            <View style={styles.codBadge}>
              <AppText style={styles.codBadgeText}>COD</AppText>
            </View>
          )}
        </View>
      </View>

      {!!apiError && (
        <View style={styles.errorBanner}>
          <AppText style={styles.errorText}>{apiError}</AppText>
        </View>
      )}

      {/* Reject reason picker */}
      {rejectOpen && (
        <View style={styles.rejectSheet}>
          <AppText style={styles.rejectTitle}>Why are you rejecting?</AppText>
          <View style={styles.rejectOptions}>
            {REJECT_REASONS.map(r => (
              <Pressable
                key={r.id}
                onPress={() => setRejectReason(r.id)}
                style={[
                  styles.rejectChip,
                  rejectReason === r.id && styles.rejectChipSelected,
                ]}>
                <AppText
                  style={[
                    styles.rejectChipText,
                    rejectReason === r.id && styles.rejectChipTextSelected,
                  ]}>
                  {r.label}
                </AppText>
              </Pressable>
            ))}
          </View>
          <View style={styles.rejectActions}>
            <OutlineButton
              label="Back"
              onPress={() => setRejectOpen(false)}
              style={styles.rejectHalf}
            />
            <PrimaryButton
              label="Confirm Reject"
              onPress={() => void handleRejectConfirm()}
              style={[styles.rejectHalf, {backgroundColor: colors.danger}]}
            />
          </View>
        </View>
      )}

      {/* Actions */}
      {!rejectOpen && (
        <View style={styles.actions}>
          {accepting ? (
            <ActivityIndicator color={colors.primary} size="large" />
          ) : (
            <>
              <PrimaryButton
                label="Accept Order"
                onPress={() => void handleAccept()}
                style={styles.acceptBtn}
              />
              <OutlineButton
                label="Reject"
                onPress={() => setRejectOpen(true)}
                style={styles.rejectBtn}
              />
            </>
          )}
        </View>
      )}

      {state.incomingOrderQueue.length > 0 && (
        <AppText style={styles.queueHint}>
          +{state.incomingOrderQueue.length} more order
          {state.incomingOrderQueue.length > 1 ? 's' : ''} waiting
        </AppText>
      )}
    </View>
  );
}

function MetaChip({value, label}: {value: string; label: string}) {
  return (
    <View style={styles.metaChip}>
      <AppText style={styles.metaValue}>{value || '—'}</AppText>
      <AppText style={styles.metaLabel}>{label}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#111827',
    paddingHorizontal: 20,
    paddingBottom: 28,
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    marginBottom: 24,
  },
  timerRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerArc: {
    position: 'absolute',
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 4,
  },
  timerText: {
    fontWeight: '900',
    fontSize: 20,
  },
  timerLabels: {flex: 1},
  kicker: {
    fontWeight: '700',
    fontSize: 11,
    color: 'rgba(255,255,255,0.55)',
    letterSpacing: 1.2,
  },
  orderNum: {
    fontWeight: '800',
    fontSize: 22,
    color: '#FFFFFF',
    marginTop: 2,
  },
  payoutText: {
    fontWeight: '600',
    fontSize: 14,
    color: colors.primary,
    marginTop: 2,
  },
  card: {
    backgroundColor: '#1F2937',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 16,
    marginBottom: 16,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  metaChip: {flex: 1, alignItems: 'center'},
  metaValue: {fontWeight: '800', fontSize: 15, color: '#FFFFFF'},
  metaLabel: {fontWeight: '400', fontSize: 11, color: 'rgba(255,255,255,0.5)', marginTop: 2},
  errorBanner: {
    backgroundColor: 'rgba(239,68,68,0.15)',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 12,
  },
  errorText: {fontWeight: '600', fontSize: 13, color: '#FCA5A5'},
  codBadge: {
    alignSelf: 'center',
    backgroundColor: '#FEF3C7',
    borderRadius: 6,
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  codBadgeText: {fontWeight: '800', fontSize: 11, color: '#92400E'},
  rejectSheet: {
    backgroundColor: '#1F2937',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 16,
    marginBottom: 12,
  },
  rejectTitle: {fontWeight: '700', fontSize: 14, color: '#FFFFFF', marginBottom: 12},
  rejectOptions: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  rejectChip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  rejectChipSelected: {
    borderColor: colors.danger,
    backgroundColor: 'rgba(239,68,68,0.15)',
  },
  rejectChipText: {fontWeight: '600', fontSize: 13, color: 'rgba(255,255,255,0.7)'},
  rejectChipTextSelected: {color: '#FCA5A5'},
  rejectActions: {flexDirection: 'row', gap: 10, marginTop: 14},
  rejectHalf: {flex: 1, width: undefined},
  actions: {
    flex: 1,
    justifyContent: 'flex-end',
    gap: 12,
  },
  acceptBtn: {},
  rejectBtn: {},
  queueHint: {
    textAlign: 'center',
    fontWeight: '600',
    fontSize: 12,
    color: 'rgba(255,255,255,0.45)',
    marginTop: 12,
  },
});
