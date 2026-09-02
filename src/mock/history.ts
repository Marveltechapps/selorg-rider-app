import type {HistoryEntry} from '../types';

/** `history` — standard completed deliveries */
export const HISTORY: HistoryEntry[] = [
  {
    time: 'Today, 11:42 AM',
    addr: '142, 3rd Cross, HSR Layout',
    num: '#SG-2041',
    items: 8,
    dist: '2.4 km',
    payout: 52,
  },
  {
    time: 'Today, 10:58 AM',
    addr: '27, Indiranagar 100ft Rd',
    num: '#SG-2038',
    items: 5,
    dist: '3.1 km',
    payout: 38,
  },
  {
    time: 'Today, 10:15 AM',
    addr: '89, Sony World Signal, Koramangala',
    num: '#SG-2033',
    items: 12,
    dist: '1.8 km',
    payout: 61,
  },
  {
    time: 'Today, 9:30 AM',
    addr: '5B, Ejipura Main Rd',
    num: '#SG-2029',
    items: 3,
    dist: '2.0 km',
    payout: 34,
  },
];

/** the single completed bulk batch shown in history + its detail screen */
export const BULK_HISTORY = {
  id: 'BD-10475',
  when: 'Yesterday, 6:20 PM',
  route: 'Koramangala → HSR Layout',
  summaryLine: '18 orders · 17 delivered · 14.2 km',
  earning: '₹868',
  detail: {
    orders: 18,
    delivered: 17,
    failed: 1,
    vehicle: 'Auto · KA 01 AB 1234',
    distance: '14.2 km',
    duration: '1h 12m',
    earnings: '₹868',
  },
};
