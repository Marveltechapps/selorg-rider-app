/**
 * Incoming order offers.
 *
 * Shows every pending offer at once as a stack of cards — payout, the two legs
 * (rider → pickup hub, hub → customer) and per-card Accept / ✕ — rather than
 * one order at a time. Riders compare offers before committing, and a second
 * order arriving must not replace the one being read.
 *
 * Each card expires on its own `expiresAt`; the list closes when the last one
 * is gone. Opened by the socket, by the FCM full-screen alert, and on cold
 * start from a stored pending orderId.
 */
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {AppText} from '../../components/common/AppText';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {OutlineButton} from '../../components/buttons/OutlineButton';
import {useRider} from '../../store/RiderContext';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {orderApi} from '../../services/api/orderApi';
import {orderAlertSound} from '../../services/audio/orderAlertSound';
import {colors} from '../../theme';
import type {IncomingOrderPayload} from '../../types';

const REJECT_REASONS = [
  {id: 'too_far', label: 'Too far away'},
  {id: 'busy', label: 'Already on another order'},
  {id: 'vehicle', label: 'Vehicle issue'},
  {id: 'other', label: 'Other'},
];

/**
 * The push carries `time` as a bare minute count (e.g. "35"), while the API
 * sends it pre-formatted ("35 min"). Render a unit either way rather than a
 * naked number.
 */
function formatEta(time: string): string {
  const trimmed = String(time).trim();
  return /^\d+$/.test(trimmed) ? `${trimmed} min` : trimmed;
}

/** Seconds left on an offer, floored at 0. */
function secondsLeft(expiresAt: number, now: number): number {
  return Math.max(0, Math.ceil((expiresAt - now) / 1000));
}

export function IncomingOrderScreen() {
  const insets = useSafeAreaInsets();
  const nav = useAppNavigation();
  const {state, actions} = useRider();

  // The head order plus the queue behind it — one flat list of live offers.
  const offers = useMemo<IncomingOrderPayload[]>(
    () =>
      state.incomingOrder
        ? [state.incomingOrder, ...state.incomingOrderQueue]
        : state.incomingOrderQueue,
    [state.incomingOrder, state.incomingOrderQueue],
  );

  const [now, setNow] = useState(() => Date.now());
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorById, setErrorById] = useState<Record<string, string>>({});
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState<string | null>(null);
  /** Brief message after an offer disappears from under the rider. */
  const [toast, setToast] = useState('');

  // Suppresses the auto-close effect while navigating to the accepted order.
  const navigatingAwayRef = useRef(false);
  const ordersRef = useRef(state.orders);
  ordersRef.current = state.orders;

  useEffect(() => {
    if (!toast) {
      return;
    }
    const t = setTimeout(() => setToast(''), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  // One ticker drives every card's countdown.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // Alert rings while any offer is live.
  const hasOffers = offers.length > 0;
  useEffect(() => {
    if (!hasOffers) {
      orderAlertSound.stop();
      return;
    }
    orderAlertSound.start();
    return () => orderAlertSound.stop();
  }, [hasOffers]);

  // Drop offers whose timer has run out.
  useEffect(() => {
    for (const offer of offers) {
      if (secondsLeft(offer.expiresAt, now) === 0) {
        actions.dismissIncomingOrderById(offer.orderId);
      }
    }
  }, [now, offers, actions]);

  // Close once the last offer is gone.
  useEffect(() => {
    if (offers.length === 0 && !navigatingAwayRef.current && nav.canGoBack()) {
      nav.goBack();
    }
  }, [offers.length, nav]);

  const setError = useCallback((orderId: string, message: string) => {
    setErrorById(prev => ({...prev, [orderId]: message}));
  }, []);

  const handleAccept = useCallback(
    async (offer: IncomingOrderPayload) => {
      if (busyId) {
        return;
      }
      setBusyId(offer.orderId);
      setErrorById(prev => ({...prev, [offer.orderId]: ''}));
      orderAlertSound.stop();
      try {
        const result = await orderApi.accept(offer.orderId);
        if (!result.ok) {
          setBusyId(null);
          // Lost the race: the order is gone for good, so drop the card instead
          // of leaving a dead offer the rider can tap again.
          if (
            result.appCode === 'ORDER_ALREADY_ASSIGNED' ||
            result.appCode === 'ORDER_CANCELLED'
          ) {
            setToast(
              result.appCode === 'ORDER_CANCELLED'
                ? 'That order was cancelled.'
                : 'Another rider accepted that order.',
            );
            actions.dismissIncomingOrderById(offer.orderId);
            // Remove from Available list so losers do not see a dead accept CTA.
            actions.patch({
              orders: ordersRef.current.filter(o => o.id !== offer.orderId),
            });
            return;
          }
          setError(offer.orderId, result.error || 'Could not accept order');
          orderAlertSound.start();
          return;
        }
        navigatingAwayRef.current = true;
        actions.acceptOrder(offer.orderId);
        actions.dismissIncomingOrderById(offer.orderId);
        // This screen is a fullScreenModal: on iOS a pushed screen opens behind
        // it, leaving the rider on an empty modal. Replace the modal instead.
        nav.replace('Accept');
      } catch {
        setError(offer.orderId, 'Network error. Please try again.');
        setBusyId(null);
        orderAlertSound.start();
      }
    },
    [busyId, actions, nav, setError],
  );

  const handleRejectConfirm = useCallback(async () => {
    const orderId = rejectingId;
    if (!orderId) {
      return;
    }
    setRejectingId(null);
    const reason = rejectReason || 'rider_rejected';
    setRejectReason(null);
    try {
      await orderApi.cancel(orderId, reason);
    } catch {
      // Best-effort: the offer is dropped locally either way.
    }
    actions.dismissIncomingOrderById(orderId);
  }, [rejectingId, rejectReason, actions]);

  if (offers.length === 0) {
    return <View style={styles.root} />;
  }

  return (
    <View style={[styles.root, {paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right}]}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.card} />
      <View style={styles.flexFill}>

      <View style={styles.header}>
        <AppText style={styles.headerTitle}>
          {offers.length} Order{offers.length > 1 ? 's' : ''}
        </AppText>
        <View style={styles.onPill}>
          <AppText style={styles.onPillText}>ON</AppText>
          <View style={styles.onPillDot} />
        </View>
      </View>

      {!!toast && (
        <View style={styles.toast}>
          <AppText style={styles.toastText}>{toast}</AppText>
        </View>
      )}

      <ScrollView
        style={styles.flexFill}
        contentContainerStyle={[
          styles.list,
          {paddingBottom: insets.bottom + 24},
        ]}
        showsVerticalScrollIndicator={false}>
        {offers.map((offer, index) => (
          <OfferCard
            key={offer.orderId}
            offer={offer}
            highlighted={index === 0}
            secondsLeft={secondsLeft(offer.expiresAt, now)}
            busy={busyId === offer.orderId}
            disabled={!!busyId && busyId !== offer.orderId}
            error={errorById[offer.orderId] || ''}
            onAccept={() => void handleAccept(offer)}
            onReject={() => setRejectingId(offer.orderId)}
          />
        ))}
      </ScrollView>

      {!!rejectingId && (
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
              onPress={() => {
                setRejectingId(null);
                setRejectReason(null);
              }}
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
      </View>
    </View>
  );
}

function OfferCard({
  offer,
  highlighted,
  secondsLeft: timeLeft,
  busy,
  disabled,
  error,
  onAccept,
  onReject,
}: {
  offer: IncomingOrderPayload;
  highlighted: boolean;
  secondsLeft: number;
  busy: boolean;
  disabled: boolean;
  error: string;
  onAccept: () => void;
  onReject: () => void;
}) {
  const urgent = timeLeft <= 10;

  return (
    <View style={[styles.card, highlighted && styles.cardHighlighted]}>
      <View style={styles.cardTopRow}>
        <AppText style={styles.payout}>₹{offer.payout}</AppText>
        <View style={[styles.timerChip, urgent && styles.timerChipUrgent]}>
          <AppText
            style={[styles.timerText, urgent && styles.timerTextUrgent]}>
            {timeLeft}s
          </AppText>
        </View>
      </View>

      <View style={styles.legs}>
        <View style={styles.gutter}>
          <View style={styles.dotPickup} />
          <View style={styles.legLine} />
          <View style={styles.arrowHead} />
        </View>

        <View style={styles.legBodies}>
          <View style={styles.leg}>
            {/* Blank when the rider has no recent GPS fix — never a fake 0 km. */}
            {!!offer.pickupDistance && (
              <AppText style={styles.legDistance}>
                {offer.pickupDistance}
              </AppText>
            )}
            <AppText style={styles.legAddress} numberOfLines={2}>
              {offer.pickup || 'Pickup hub'}
            </AppText>
          </View>

          <View style={[styles.leg, styles.legDrop]}>
            {!!offer.distance && (
              <AppText style={styles.legDistance}>{offer.distance}</AppText>
            )}
            <AppText style={styles.legAddress} numberOfLines={3}>
              {offer.deliver || 'Delivery address'}
            </AppText>
          </View>
        </View>
      </View>

      <View style={styles.metaRow}>
        {!!offer.time && <MetaPill text={formatEta(offer.time)} />}
        {offer.items > 0 && (
          <MetaPill text={`${offer.items} item${offer.items > 1 ? 's' : ''}`} />
        )}
        {offer.paymentMode === 'cod' && <MetaPill text="COD" tone="warn" />}
      </View>

      {!!error && (
        <View style={styles.errorBanner}>
          <AppText style={styles.errorText}>{error}</AppText>
        </View>
      )}

      <View style={styles.cardActions}>
        {busy ? (
          <ActivityIndicator color={colors.primary} style={styles.cardBusy} />
        ) : (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Reject order"
              onPress={onReject}
              disabled={disabled}
              style={[styles.rejectCircle, disabled && styles.actionDisabled]}>
              <AppText style={styles.rejectCircleText}>✕</AppText>
            </Pressable>
            <PrimaryButton
              label="Accept"
              onPress={onAccept}
              disabled={disabled}
              style={styles.acceptBtn}
            />
          </>
        )}
      </View>
    </View>
  );
}

function MetaPill({text, tone}: {text: string; tone?: 'warn'}) {
  return (
    <View style={[styles.metaPill, tone === 'warn' && styles.metaPillWarn]}>
      <AppText
        style={[styles.metaPillText, tone === 'warn' && styles.metaPillTextWarn]}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.screen,
  },
  flexFill: {flex: 1},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.ink,
  },
  onPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  onPillText: {
    color: colors.white,
    fontWeight: '700',
    fontSize: 13,
    letterSpacing: 0.4,
  },
  onPillDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.white,
  },
  toast: {
    marginHorizontal: 16,
    marginTop: 12,
    backgroundColor: colors.fieldBg2,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  toastText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  list: {
    paddingHorizontal: 16,
    paddingTop: 16,
    gap: 16,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
  },
  cardHighlighted: {
    borderWidth: 2,
    borderColor: colors.primary,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  payout: {
    fontSize: 34,
    fontWeight: '800',
    color: colors.ink,
  },
  timerChip: {
    backgroundColor: colors.primaryTint,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  timerChipUrgent: {
    backgroundColor: colors.dangerBg,
  },
  timerText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  timerTextUrgent: {
    color: colors.danger,
  },
  legs: {
    flexDirection: 'row',
    marginTop: 16,
    gap: 12,
  },
  gutter: {
    alignItems: 'center',
    paddingTop: 6,
  },
  dotPickup: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.ink,
  },
  legLine: {
    width: 2,
    flex: 1,
    minHeight: 40,
    backgroundColor: colors.borderStrong,
    marginVertical: 4,
  },
  arrowHead: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: colors.ink,
  },
  legBodies: {
    flex: 1,
  },
  leg: {
    flex: 1,
  },
  legDrop: {
    marginTop: 18,
  },
  legDistance: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.ink,
    marginBottom: 2,
  },
  legAddress: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 16,
  },
  metaPill: {
    backgroundColor: colors.fieldBg2,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  metaPillWarn: {
    backgroundColor: colors.warnBg,
  },
  metaPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  metaPillTextWarn: {
    color: colors.warn,
  },
  errorBanner: {
    marginTop: 12,
    backgroundColor: colors.dangerBg,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  errorText: {
    color: colors.danger,
    fontSize: 13,
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 18,
  },
  cardBusy: {
    flex: 1,
    height: 52,
  },
  rejectCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rejectCircleText: {
    fontSize: 20,
    color: colors.textMuted,
    lineHeight: 24,
  },
  actionDisabled: {
    opacity: 0.4,
  },
  acceptBtn: {
    flex: 1,
    height: 52,
    borderRadius: 26,
  },
  rejectSheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 32,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  rejectTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.ink,
    marginBottom: 14,
  },
  rejectOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  rejectChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    backgroundColor: colors.fieldBg,
  },
  rejectChipSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryTint,
  },
  rejectChipText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  rejectChipTextSelected: {
    color: colors.primary,
    fontWeight: '700',
  },
  rejectActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 18,
  },
  rejectHalf: {
    flex: 1,
  },
});
