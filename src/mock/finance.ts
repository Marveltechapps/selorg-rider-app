import type {PayMethod} from '../types';
import {colors} from '../theme';

export const PAY_METHODS: Array<{
  id: PayMethod;
  icon: string;
  iconBg: string;
  label: string;
  sub: string;
}> = [
  {
    id: 'upi',
    icon: 'smartphone',
    iconBg: `rgba(${colors.primaryRgb},.1)`,
    label: 'UPI',
    sub: 'Pay through Worldline',
  },
  {
    id: 'bank',
    icon: 'bank',
    iconBg: 'rgba(37,99,235,.1)',
    label: 'Bank transfer',
    sub: 'Net banking through Worldline',
  },
  {
    id: 'card',
    icon: 'card',
    iconBg: 'rgba(124,58,237,.1)',
    label: 'Card',
    sub: 'Debit or credit through Worldline',
  },
];

export function payMethodName(id: string): string {
  return PAY_METHODS.find(m => m.id === id)?.label ?? id;
}

export function depositBtnLabel(method: string): string {
  if (method === 'bank') {
    return 'Pay with net banking';
  }
  if (method === 'card') {
    return 'Pay with card';
  }
  return 'Pay with UPI';
}
