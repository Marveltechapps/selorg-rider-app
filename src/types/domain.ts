/** Domain models — shapes shared by mock data, services and the store. */

export type LoginMethod = 'mobile' | 'whatsapp' | 'email';
export type AuthIntent = 'login' | 'signup' | null;
export type AccountStatus = 'none' | 'pending' | 'approved';

export type FlowScreen =
  | 'accept'
  | 'travel'
  | 'bag'
  | 'nav'
  | 'photo'
  | 'complete'
  | null;

export type DeliveryMode = 'standard' | 'bulk';
export type VehicleType = 'motorcycle' | 'auto' | 'van';

export type BulkBatchStatus =
  | 'assigned'
  | 'loading'
  | 'ready'
  | 'dispatched'
  | 'in_transit'
  | 'completed';

export type BulkStopPhase = 'toNav' | 'navigating' | 'arrived';
export type BulkStopStatus = 'pending' | 'delivered' | 'failed';

export interface Order {
  id: string;
  num: string;
  raw: string;
  payout: number;
  pickup: string;
  bay: string;
  deliver: string;
  distance: string;
  time: string;
  items: number;
  priority: boolean;
}

export interface OrderItem {
  name: string;
  qty: string;
}

export interface BulkOrder {
  customer: string;
  num: string;
  addr: string;
  bag: string;
  dist: string;
  eta: string;
  items: number;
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
