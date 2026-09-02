import {BULK_BATCH_ID, BULK_ORDERS, ORDERS, ORDER_ITEMS, SLOTS} from '../mock';
import type {BulkStop, BulkStopStatus, DeliveryMode, Order} from '../types';
import type {RiderState} from './state';

/* ------------------------------------------------------------------ */
/* standard delivery                                                   */
/* ------------------------------------------------------------------ */

export const activeOrder = (s: RiderState): Order =>
  ORDERS.find(o => o.id === s.activeId) || ORDERS[0];

export const availableOrders = (s: RiderState): Order[] =>
  ORDERS.filter(o => o.id !== s.activeId);

export const checkedCount = (s: RiderState): number =>
  Object.values(s.checked).filter(Boolean).length;

export const allItemsChecked = (s: RiderState): boolean =>
  checkedCount(s) === ORDER_ITEMS.length;

export const FLOW_LABELS: Record<string, string> = {
  accept: 'Accepted · Head to store',
  travel: 'On the way to store',
  bag: 'At store · Collecting',
  nav: 'Out for delivery',
  photo: 'Capturing proof',
  complete: 'Delivered',
};

export const activeShiftLabel = (s: RiderState): string =>
  s.isOnline
    ? (SLOTS.find(x => x.id === s.activeShiftId) || SLOTS[0]).time
    : 'Not working · tap to go online';

export const phoneMasked = (s: RiderState): string =>
  s.phone ? `${s.phone.slice(0, 5)} ${s.phone.slice(5)}` : '98765 43210';

export const otpTarget = (s: RiderState): string =>
  s.loginMethod === 'email' ? s.email : `+91 ${phoneMasked(s)}`;

export const bookedCount = (s: RiderState): number =>
  SLOTS.filter(sl =>
    s.booked[sl.id] !== undefined ? s.booked[sl.id] : sl.booked,
  ).length;

export const isSlotBooked = (s: RiderState, id: string): boolean => {
  const def = SLOTS.find(sl => sl.id === id)?.booked ?? false;
  return s.booked[id] !== undefined ? s.booked[id] : def;
};

/* ------------------------------------------------------------------ */
/* onboarding                                                          */
/* ------------------------------------------------------------------ */

export const obDocsCount = (s: RiderState) =>
  Object.values(s.obDocs).filter(Boolean).length;
export const obKitCount = (s: RiderState) =>
  Object.values(s.obKit).filter(Boolean).length;

export const appId = (s: RiderState): string =>
  'SL-RA-' +
  (s.obVehicleNo ? s.obVehicleNo.replace(/[^0-9]/g, '').slice(-4) : '2048');

/* ------------------------------------------------------------------ */
/* float cash                                                          */
/* ------------------------------------------------------------------ */

export const BASE_FLOAT_TXNS_INLINE = [
  {
    label: 'COD collected · #SG-2041',
    amt: '+₹520',
    pos: true,
    time: '11:42 AM',
  },
  {
    label: 'Deposit to Selorg wallet',
    amt: '−₹1,200',
    pos: false,
    time: '10:00 AM',
  },
  {
    label: 'COD collected · #SG-2038',
    amt: '+₹380',
    pos: true,
    time: '10:58 AM',
  },
  {
    label: 'COD collected · #SG-2033',
    amt: '+₹340',
    pos: true,
    time: '10:15 AM',
  },
];

export const floatTxns = (s: RiderState) => [
  ...s.extraTxns,
  ...BASE_FLOAT_TXNS_INLINE,
];

/* ------------------------------------------------------------------ */
/* bulk delivery — port of bulkData()                                  */
/* ------------------------------------------------------------------ */

export interface BulkStatusMeta {
  label: string;
  color: string;
  bg: string;
}

export const BULK_STATUS_META: Record<BulkStopStatus, BulkStatusMeta> = {
  pending: {label: 'Upcoming', color: '#9CA3AF', bg: '#F3F4F6'},
  delivered: {label: 'Delivered', color: '#237227', bg: 'rgba(35,114,39,.1)'},
  failed: {label: 'Failed', color: '#E7000B', bg: '#FEF2F2'},
};

export interface BulkView {
  batchId: string;
  vehicleLabel: string;
  vehicleNo: string;
  total: number;
  completed: number;
  failed: number;
  remaining: number;
  allDone: boolean;
  notDone: boolean;
  stops: BulkStop[];
  currentIdx: number;
  current: BulkStop | null;
  loadedCount: number;
  allLoaded: boolean;
  missingCount: number;
  progressPct: string;
  homeCardLabel: string;
  filteredStops: BulkStop[];
  detailStop: BulkStop | null;
  phaseBtnLabel: string;
  summary: {
    total: number;
    completed: number;
    failed: number;
    distance: string;
    duration: string;
    earning: number;
  };
  deliveryMode: DeliveryMode;
}

export function selectBulk(s: RiderState): BulkView {
  const total = BULK_ORDERS.length;
  const stops: BulkStop[] = BULK_ORDERS.map((o, i) => ({
    ...o,
    idx: i,
    status: s.bulkStatuses[i] || 'pending',
  }));
  const currentIdx = stops.findIndex(st => st.status === 'pending');
  const allDone = currentIdx === -1;
  const completed = stops.filter(st => st.status === 'delivered').length;
  const failed = stops.filter(st => st.status === 'failed').length;
  const remaining = total - completed - failed;
  const current = !allDone ? stops[currentIdx] : null;

  const loadedCount = BULK_ORDERS.filter(o => s.bulkLoaded[o.bag]).length;
  const allLoaded = loadedCount === total;

  const filteredStops = stops.filter(st => {
    if (s.bulkFilter !== 'all') {
      if (s.bulkFilter === 'current') {
        if (st.idx !== currentIdx) {
          return false;
        }
      } else if (st.status !== s.bulkFilter) {
        return false;
      }
    }
    if (s.bulkSearch.trim()) {
      const q = s.bulkSearch.trim().toLowerCase();
      if (
        !(
          st.customer.toLowerCase().includes(q) ||
          st.num.toLowerCase().includes(q) ||
          st.addr.toLowerCase().includes(q)
        )
      ) {
        return false;
      }
    }
    return true;
  });

  const detailStop = s.bulkDetailIdx != null ? stops[s.bulkDetailIdx] : current;

  const phaseBtnLabel =
    {
      toNav: 'Start Navigation',
      navigating: 'Mark Arrived',
      arrived: 'Deliver Order',
    }[s.bulkStopPhase] || 'Start Navigation';

  const deliveryMode: DeliveryMode =
    s.vehicleType === 'auto' || s.vehicleType === 'van' ? 'bulk' : 'standard';

  return {
    batchId: BULK_BATCH_ID,
    vehicleLabel: (s.vehicleType || 'auto').toUpperCase(),
    vehicleNo: s.epVehicle,
    total,
    completed,
    failed,
    remaining,
    allDone,
    notDone: !allDone,
    stops,
    currentIdx,
    current,
    loadedCount,
    allLoaded,
    missingCount: total - loadedCount,
    progressPct: Math.round(((completed + failed) / total) * 100) + '%',
    homeCardLabel:
      s.bulkBatchStatus === 'assigned'
        ? 'View Batch'
        : s.bulkBatchStatus === 'loading'
        ? 'Continue Loading'
        : 'Continue Delivery',
    filteredStops,
    detailStop,
    phaseBtnLabel,
    summary: {
      total,
      completed,
      failed,
      distance: '14.6 km',
      duration: '58 min',
      earning: 420 + completed * 26,
    },
    deliveryMode,
  };
}

export const deliveryMode = (s: RiderState): DeliveryMode =>
  s.vehicleType === 'auto' || s.vehicleType === 'van' ? 'bulk' : 'standard';
