import type {EarningsDay} from '../types';

export const WEEK_EARNINGS = {
  weekTotal: '₹6,480',
  deliveries: 68,
  avgPerOrder: '₹95',
  onlineHours: '28.5h',
  nextPayout: '₹6,480',
  nextPayoutWhen: 'in 2 days',
  nextPayoutSchedule: 'Every Monday · UPI',
  breakdown: [
    {label: 'Standard Deliveries', value: '₹4,120', purple: false},
    {label: 'Bulk Delivery', value: '₹1,680', purple: true},
    {label: 'Incentives', value: '₹680', purple: false},
  ],
};

/** `week` */
export const DAILY_BREAKDOWN: EarningsDay[] = [
  {day: 'MON', date: 'Mon, 12 Feb', orders: 11, hours: '4.5h', amount: '980'},
  {day: 'SUN', date: 'Sun, 11 Feb', orders: 15, hours: '6.0h', amount: '1,340'},
  {day: 'SAT', date: 'Sat, 10 Feb', orders: 18, hours: '7.0h', amount: '1,620'},
  {day: 'FRI', date: 'Fri, 9 Feb', orders: 13, hours: '5.5h', amount: '1,180'},
  {day: 'THU', date: 'Thu, 8 Feb', orders: 11, hours: '5.5h', amount: '1,360'},
];

export const HOME_PERFORMANCE = {
  codCollected: '₹1,240',
  ordersDelivered: '14',
  onlineHours: '5.2',
  slotsCompleted: '2',
  incentiveTarget: 'Complete 20 orders',
  incentiveEarned: '₹150 earned',
  incentiveProgressPct: 70,
  incentiveProgressLabel: '14/20 Orders',
  incentiveFootnote: 'Delivered on time: 13, late: 1',
};
