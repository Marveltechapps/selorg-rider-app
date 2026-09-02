import type {Order, OrderItem} from '../types';

/** `ORDERS` from Selorg Rider.dc.html */
export const ORDERS: Order[] = [
  {
    id: 'A',
    num: '#SG-2048',
    raw: '2048',
    payout: 52,
    pickup: 'Selorg Darkstore — Koramangala',
    bay: 'Bay 3 · Rack B',
    deliver: '142, 3rd Cross, HSR Layout',
    distance: '2.4 km',
    time: '12 min',
    items: 8,
    priority: true,
  },
  {
    id: 'B',
    num: '#SG-2051',
    raw: '2051',
    payout: 38,
    pickup: 'Selorg Darkstore — Koramangala',
    bay: 'Bay 1 · Rack A',
    deliver: '27, Indiranagar 100ft Rd',
    distance: '3.1 km',
    time: '16 min',
    items: 5,
    priority: false,
  },
];

/** `ITEMS` — the bag contents shown on the Verify & Collect screen. */
export const ORDER_ITEMS: OrderItem[] = [
  {name: 'Organic Bananas', qty: '2 bunches'},
  {name: 'Farm Fresh Eggs', qty: '1 tray (6)'},
  {name: 'Whole Wheat Bread', qty: '1 loaf'},
  {name: 'Amul Milk 1L', qty: '2 packs'},
];
