import {DAILY_BREAKDOWN, HISTORY, SLOTS, WEEK_EARNINGS} from '../../mock';
import type {EarningsDay, HistoryEntry, ShiftSlot} from '../../types';
import {mockDelay} from './client';

export interface RiderApi {
  getShifts(): Promise<ShiftSlot[]>;
  bookShift(id: string, booked: boolean): Promise<{ok: true}>;
  getEarningsSummary(): Promise<typeof WEEK_EARNINGS>;
  getDailyBreakdown(): Promise<EarningsDay[]>;
  getHistory(): Promise<HistoryEntry[]>;
  recordDeposit(
    amount: number,
    method: string,
  ): Promise<{ok: true; ref: string}>;
}

export const riderApi: RiderApi = {
  getShifts: () => mockDelay(SLOTS),
  bookShift: () => mockDelay({ok: true}),
  getEarningsSummary: () => mockDelay(WEEK_EARNINGS),
  getDailyBreakdown: () => mockDelay(DAILY_BREAKDOWN),
  getHistory: () => mockDelay(HISTORY),
  recordDeposit: () =>
    mockDelay({
      ok: true,
      ref: 'DP' + Math.floor(100000 + Math.random() * 900000),
    }),
};
