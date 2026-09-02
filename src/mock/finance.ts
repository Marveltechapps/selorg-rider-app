import type {FloatTxn} from '../types';

export const DEFAULT_FLOAT_CASH = 840;

/** the always-present transactions below any freshly recorded deposits */
export const BASE_FLOAT_TXNS: FloatTxn[] = [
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

export const PAY_METHODS = [
  {
    id: 'upi' as const,
    icon: '📲',
    iconBg: 'rgba(35,114,39,.1)',
    label: 'UPI',
    sub: 'GPay, PhonePe, Paytm & more',
  },
  {
    id: 'bank' as const,
    icon: '🏦',
    iconBg: '#EFF6FF',
    label: 'Bank Transfer',
    sub: 'IMPS / NEFT to Selorg account',
  },
  {
    id: 'card' as const,
    icon: '💳',
    iconBg: '#FAF5FF',
    label: 'Debit / Credit Card',
    sub: 'Visa, Mastercard, RuPay',
  },
];

export const payMethodName = (m: 'upi' | 'bank' | 'card'): string =>
  m === 'upi' ? 'UPI' : m === 'bank' ? 'Bank Transfer' : 'Card';

export const depositBtnLabel = (m: 'upi' | 'bank' | 'card'): string =>
  m === 'upi'
    ? 'Pay via UPI'
    : m === 'bank'
    ? 'Continue to Bank Transfer'
    : 'Pay with Card';
