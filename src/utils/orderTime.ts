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
