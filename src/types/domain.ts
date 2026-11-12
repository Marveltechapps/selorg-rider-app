/** Domain models — shapes shared by mock data, services and the store. */

export type LoginMethod = 'mobile' | 'whatsapp' | 'email';
export type AuthIntent = 'login' | 'signup' | null;
export type AccountStatus = 'none' | 'pending' | 'approved' | 'docs_required';

export type FlowScreen =
  | 'accept'
  | 'travel'
  | 'bag'
  | 'nav'
  | 'photo'
  | 'complete'
  | null;

export type DeliveryMode = 'standard' | 'bulk';
/** Runtime vehicle type — aligned with backend picker vehicle enums. */
export type VehicleType =
  | 'bike'
  | 'scooter'
  | 'ev'
  | 'cycle'
  | 'auto'
  | 'van'
  | 'ev_auto'
  | 'motorcycle';

export type BulkBatchStatus =
  | 'assigned'
  | 'loading'
  | 'ready'
  | 'dispatched'
  | 'in_transit'
  | 'completed';

export type BulkStopPhase = 'toNav' | 'navigating' | 'arrived';
export type BulkStopStatus = 'pending' | 'delivered' | 'failed';

export interface LatLngPoint {
  latitude: number;
  longitude: number;
}

export interface Order {
  id: string;
  num: string;
  raw: string;
  payout: number;
  pickup: string;
  bay: string;
  deliver: string;
  distance: string;
  /** Rider → pickup hub, e.g. "0.4 km". Empty when GPS is stale or absent. */
  pickupDistance: string;
  time: string;
  items: number;
  priority: boolean;
  /** Darkstore warehouseKey (`kor` / `hsr` / `ind`) when this is a mock order. */
  hubId?: string;
  /** Pickup darkstore coordinates (for Travel map). */
  pickupCoords?: LatLngPoint;
  /** Customer drop coordinates (for Nav map). */
  deliverCoords?: LatLngPoint;
  customerName?: string;
  /** Masked for display only — e.g. "+91 XXXXXX4321". Never the real number. */
  customerMaskedPhone?: string;
  riderStage?: string;
  assignedToMe?: boolean;
  paymentMode?: 'cod' | 'prepaid';
  codAmount?: number | null;
  deliveryNote?: string;
  tip?: number | null;
  /** ISO timestamp of when the customer placed the order. */
  placedAt?: string | null;
  /** ISO timestamp of when this rider accepted the order. */
  acceptedAt?: string | null;
  /** ISO timestamp when the 2-hour delivery window ends. */
  deliveryDeadlineAt?: string | null;
}

export interface OrderItem {
  name: string;
  qty: string;
  image?: string | null;
}

export interface BulkOrder {
  id?: string;
  customer: string;
  num: string;
  addr: string;
  bag: string;
  dist: string;
  eta: string;
  items: number;
  phone?: string;
  /** Underlying shared order — the masked-call endpoint needs this, not the stop id. */
  orderId?: string;
  latitude?: number | null;
  longitude?: number | null;
  paymentMode?: 'cod' | 'prepaid' | string;
  codAmount?: number | null;
}

/** Cash the rider must send when this stop is cash on delivery. */
export function codCollectedForStop(
  stop: {codAmount?: number | null} | null | undefined,
): number | undefined {
  const amount = Number(stop?.codAmount);
  if (!Number.isFinite(amount) || amount <= 0) return undefined;
  return Math.round(amount);
}

export interface BulkStop extends BulkOrder {
  idx: number;
  status: BulkStopStatus;
}

export interface Hub {
  id: string;
  name: string;
  dist: string;
  addr: string;
  bays: string;
  latitude?: number;
  longitude?: number;
}

export interface DocDef {
  code: string;
  label: string;
  icon: string;
  sub: string;
}

export interface KitItem {
  id: string;
  label: string;
  icon: string;
}

export interface VehicleOption {
  id: string;
  label: string;
  icon: string;
}

export interface ShiftSlot {
  id: string;
  time: string;
  label: string;
  pay: string;
  booked: boolean;
}

export interface EarningsDay {
  day: string;
  date: string;
  orders: number;
  hours: string;
  amount: string;
}

export interface HistoryEntry {
  time: string;
  addr: string;
  num: string;
  items: number;
  dist: string;
  payout: number;
}

export interface FloatTxn {
  label: string;
  amt: string;
  pos: boolean;
  time: string;
}

export interface Faq {
  q: string;
  a: string;
}

export interface LegalSection {
  h: string;
  b: string;
}

export interface LanguageOption {
  id: string;
  native: string;
  en: string;
}

export interface ChatMessage {
  me: boolean;
  text: string;
}

export type PayMethod = 'upi' | 'bank' | 'card';
export type ContactVia = 'call' | 'email' | 'chat' | null;

export type CancelReasonId =
  | 'unreachable'
  | 'refused'
  | 'address'
  | 'asked'
  | 'vehicle'
  | 'other';

export type BulkExceptionReasonId =
  | 'unreachable'
  | 'refused'
  | 'address'
  | 'other';

export interface IncomingOrderPayload {
  orderId: string;
  orderNum: string;
  pickup: string;
  deliver: string;
  payout: number;
  distance: string;
  pickupDistance?: string;
  time: string;
  items: number;
  expiresAt: number;
  paymentMode?: 'cod' | 'prepaid';
}
