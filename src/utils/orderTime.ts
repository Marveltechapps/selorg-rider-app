/**
 * Display helpers for the customer's order-placed timestamp.
 *
 * The backend sends `placedAt` as an ISO string (falling back to the order's
 * `createdAt`), so both helpers tolerate null/unparseable input and return null
 * rather than rendering "Invalid Date" in the rider's UI.
 */

function parse(iso?: string | null): Date | null {
  if (!iso) {
    return null;
  }
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** `"10:27 PM"` — the clock time the customer placed the order. */
export function placedAtTime(iso?: string | null): string | null {
  const d = parse(iso);
  if (!d) {
    return null;
  }
  return d.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

/** Rider must finish delivery within 2 hours of acceptance. Matches the backend window. */
export const RIDER_DELIVERY_WINDOW_MS = 2 * 60 * 60 * 1000;

export function orderDeliveryDeadline(order: {
  riderStage?: string | null;
  acceptedAt?: string | null;
  deliveryDeadlineAt?: string | null;
}): number | null {
  const stage = order.riderStage || '';
  if (stage !== 'accepted' && stage !== 'at_store' && stage !== 'picked_up') {
    return null;
  }
  if (order.deliveryDeadlineAt) {
    const stored = new Date(order.deliveryDeadlineAt).getTime();
    if (!Number.isNaN(stored)) {
      return stored;
    }
  }
  const accepted = parse(order.acceptedAt);
  return accepted ? accepted.getTime() + RIDER_DELIVERY_WINDOW_MS : null;
}

/** True when a held order is delivered, cancelled, or past its 2-hour window. */
export function isExpiredHold(
  order: {
    riderStage?: string | null;
    acceptedAt?: string | null;
    deliveryDeadlineAt?: string | null;
  },
  now = Date.now(),
): boolean {
  if (order.riderStage === 'delivered' || order.riderStage === 'cancelled') {
    return true;
  }
  const deadline = orderDeliveryDeadline(order);
  return deadline != null && deadline <= now;
}

/** `1:59:59` remaining until the delivery window ends. `0:00` once it has. */
export function formatCountdown(deadlineMs: number | null, now = Date.now()): string | null {
  if (deadlineMs == null) {
    return null;
  }
  const remain = Math.max(0, deadlineMs - now);
  const total = Math.ceil(remain / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** `"3 min ago"` — how long the order has been waiting. */
export function placedAgo(iso?: string | null): string | null {
  const d = parse(iso);
  if (!d) {
    return null;
  }
  const mins = Math.floor((Date.now() - d.getTime()) / 60000);
  if (mins < 1) {
    return 'just now';
  }
  if (mins < 60) {
    return `${mins} min ago`;
  }
  const hours = Math.floor(mins / 60);
  if (hours < 24) {
    const rem = mins % 60;
    return rem === 0 ? `${hours}h ago` : `${hours}h ${rem}m ago`;
  }
  return `${Math.floor(hours / 24)}d ago`;
}
