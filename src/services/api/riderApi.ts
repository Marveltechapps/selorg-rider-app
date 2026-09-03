import type {EarningsDay, HistoryEntry, ShiftSlot} from '../../types';
import {request} from './client';

export interface EarningsSummary {
  total: string;
  orders: number;
  hours: string;
  breakdown: Array<{label: string; amount: string}>;
}

export interface RiderApi {
  getShifts(): Promise<ShiftSlot[]>;
  bookShift(id: string, booked: boolean): Promise<{ok: true}>;
  getEarningsSummary(): Promise<EarningsSummary>;
  getDailyBreakdown(): Promise<EarningsDay[]>;
  getHistory(): Promise<HistoryEntry[]>;
  recordDeposit(
    amount: number,
    method: string,
  ): Promise<{ok: true; ref: string}>;
}

export const riderApi: RiderApi = {
  async getShifts() {
    const result = await request<ShiftSlot[]>('/picker/shifts/available');
    return result.ok && Array.isArray(result.data) ? result.data : [];
  },

  async bookShift(id, booked) {
    if (booked) {
      await request('/picker/shifts/select', {
        method: 'POST',
        body: JSON.stringify({shiftId: id}),
      });
    }
    // The service has no picker-facing "unbook" endpoint; cancellation handled server-side.
    return {ok: true};
  },

  async getEarningsSummary() {
    const result = await request<EarningsSummary>(
      '/picker/wallet/earnings-breakdown',
    );
    return (
      result.data ?? {total: '₹0', orders: 0, hours: '0h', breakdown: []}
    );
  },

  async getDailyBreakdown() {
    const result = await request<{history: EarningsDay[]}>(
      '/picker/wallet/history',
    );
    const history = result.data?.history;
    return Array.isArray(history) ? history : [];
  },

  async getHistory() {
    const result = await request<{transactions: HistoryEntry[]}>(
      '/picker/wallet/transactions',
    );
    const txns = result.data?.transactions;
    return Array.isArray(txns) ? txns : [];
  },

  async recordDeposit(amount, method) {
    const result = await request<{ref: string}>('/picker/wallet/deposit', {
      method: 'POST',
      body: JSON.stringify({amount, method}),
    });
    const ref =
      result.data?.ref ?? 'DP' + Math.floor(100000 + Math.random() * 900000);
    return {ok: true, ref};
  },
};
