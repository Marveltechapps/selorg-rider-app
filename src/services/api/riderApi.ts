import type {EarningsDay, HistoryEntry, ShiftSlot} from '../../types';
import type {
  CashSummaryDto,
  CashTxnDto,
  DashboardTodayDto,
  EarningsBreakdownDto,
  FloatDepositCompleteDto,
  FloatDepositSessionDto,
  FloatDepositStatusDto,
  EarningsHistoryDayDto,
  HistoryOrderDto,
  IncentiveTodayDto,
  ShiftSlotDto,
  WalletBalanceDto,
  WalletTransactionDto,
} from '../../types/api';
import {request, type ApiResult} from './client';

export interface EarningsDashboard {
  todayEarnings: number;
  weeklyEarnings: number;
  totalDeliveryEarnings: number;
  totalTips: number;
  totalEarnings: number;
  availableBalance: number;
  pendingEarnings: number;
  reservedBalance: number;
  withdrawals: Array<{
    id: string;
    amount: number;
    status: string;
    createdAt: string;
    paidAt?: string | null;
    rejectionReason?: string | null;
    notes?: string | null;
  }>;
  payouts: Array<{
    id: string;
    weekKey: string;
    cycle?: string;
    payableAmount: number;
    status: string;
    weekTips: number;
    weekDelivery: number;
    paymentReference?: string | null;
    failureReason?: string | null;
  }>;
  transactions: Array<{
    id: string;
    type: string;
    category: string;
    amount: number;
    status: string;
    description: string;
    createdAt: string;
  }>;
}

const OBJECT_ID_RE = /^[a-f\d]{24}$/i;

function isObjectId(id: string): boolean {
  return OBJECT_ID_RE.test(id);
}

function mapShift(dto: ShiftSlotDto): ShiftSlot {
  const id = String(dto?.id || dto?._id || '');
  const timeRaw =
    dto?.timeDisplay ||
    dto?.time ||
    `${dto?.startTime ?? ''} – ${dto?.endTime ?? ''}`.trim();
  const payRaw =
    dto?.payDisplay ||
    (dto?.basePayPerHour != null
      ? `₹${dto.basePayPerHour}/hr`
      : dto?.basePay != null
      ? `₹${dto.basePay}/hr`
      : '');
  return {
    id,
    time: String(timeRaw || 'Shift'),
    label: String(dto?.label || dto?.name || 'Shift'),
    pay: String(payRaw),
    booked: !!(dto?.booked || dto?.isBookedByMe),
  };
}

export interface EarningsSummary {
  total: string;
  orders: number;
  hours: string;
  avgPerOrder: string;
  breakdown: Array<{label: string; amount: string; purple?: boolean}>;
  nextPayout: string;
  nextPayoutWhen: string;
  nextPayoutSchedule: string;
}

export interface RiderApi {
  getShifts(): Promise<ShiftSlot[]>;
  bookShift(id: string, booked: boolean): Promise<ApiResult<unknown>>;
  startShift(shiftId: string): Promise<ApiResult<unknown>>;
  endShift(shiftId: string): Promise<ApiResult<unknown>>;
  getMyShifts(): Promise<ApiResult<unknown>>;
  goOnline(): Promise<ApiResult<{isOnline: boolean; mode: string}>>;
  goOffline(): Promise<ApiResult<{isOnline: boolean}>>;
  startBreak(): Promise<ApiResult<{onBreak: boolean}>>;
  endBreak(): Promise<ApiResult<{onBreak: boolean}>>;
  getBreakStatus(): Promise<ApiResult<{onBreak: boolean}>>;
  getDashboardToday(): Promise<ApiResult<DashboardTodayDto>>;
  getIncentiveToday(): Promise<ApiResult<IncentiveTodayDto>>;
  getEarningsSummary(period?: 'today' | 'week' | 'month'): Promise<EarningsSummary>;
  getDailyBreakdown(period?: 'today' | 'week' | 'month'): Promise<EarningsDay[]>;
  getHistory(
    type?: 'all' | 'standard' | 'bulk',
  ): Promise<Array<HistoryEntry & {id?: string; type?: string}>>;
  getCashSummary(): Promise<ApiResult<CashSummaryDto>>;
  getCashTransactions(): Promise<CashTxnDto[]>;
  startFloatDeposit(
    amount: number,
    method: string,
  ): Promise<ApiResult<FloatDepositSessionDto>>;
  completeFloatDeposit(
    orderId: string,
    txnId: string,
    response: unknown,
  ): Promise<ApiResult<FloatDepositCompleteDto>>;
  floatDepositStatus(orderId: string): Promise<ApiResult<FloatDepositStatusDto>>;
  getWallet(): Promise<ApiResult<WalletBalanceDto>>;
  getWalletTransactions(
    page?: number,
    limit?: number,
  ): Promise<ApiResult<WalletTransactionDto[]>>;
  getEarningsDashboard(): Promise<EarningsDashboard>;
  withdraw(amount: number, idempotencyKey: string): Promise<ApiResult<{id: string; status: string; amount: number; availableBalance: number}>>;
}

export const riderApi: RiderApi = {
  async getShifts() {
    const result = await request<ShiftSlotDto[] | {shifts: ShiftSlotDto[]}>(
      '/picker/shifts/available',
    );
    if (!result.ok || !result.data) {
      throw new Error(result.error || 'Could not load shifts');
    }
    const list = Array.isArray(result.data)
      ? result.data
      : Array.isArray(result.data.shifts)
      ? result.data.shifts
      : [];
    return list.map(mapShift).filter(s => Boolean(s.id));
  },

  async bookShift(id, booked) {
    // Design/dummy slot ids (e.g. s1) are not Mongo ObjectIds — keep local-only.
    if (!id || !isObjectId(id)) {
      return {ok: true, data: null};
    }
    if (booked) {
      return request('/picker/shifts/select', {
        method: 'POST',
        body: JSON.stringify({shiftId: id}),
      });
    }
    return request('/picker/shifts/deselect', {
      method: 'POST',
      body: JSON.stringify({shiftId: id}),
    });
  },

  async startShift(shiftId) {
    if (!isObjectId(shiftId)) {
      return {ok: true, data: null};
    }
    return request('/picker/shifts/start', {
      method: 'POST',
      body: JSON.stringify({shiftId}),
    });
  },

  async endShift(shiftId) {
    if (!isObjectId(shiftId)) {
      return {ok: true, data: null};
    }
    return request('/picker/shifts/end', {
      method: 'POST',
      body: JSON.stringify({shiftId}),
    });
  },

  async getMyShifts() {
    return request('/picker/shifts/my');
  },

  async goOnline() {
    return request<{isOnline: boolean; mode: string}>('/picker/shifts/go-online', {method: 'POST', body: JSON.stringify({})});
  },

  async goOffline() {
    return request<{isOnline: boolean}>('/picker/shifts/go-offline', {method: 'POST', body: JSON.stringify({})});
  },

  async startBreak() {
    return request<{onBreak: boolean}>('/picker/shifts/break/start', {method: 'POST', body: JSON.stringify({})});
  },

  async endBreak() {
    return request<{onBreak: boolean}>('/picker/shifts/break/end', {method: 'POST', body: JSON.stringify({})});
  },

  async getBreakStatus() {
    return request<{onBreak: boolean}>('/picker/shifts/break');
  },

  async getDashboardToday() {
    return request<DashboardTodayDto>('/picker/dashboard/today');
  },

  async getIncentiveToday() {
    return request<IncentiveTodayDto>('/picker/incentives/today');
  },

  async getEarningsSummary(period = 'week') {
    const result = await request<EarningsBreakdownDto>(
      `/picker/wallet/earnings-breakdown?period=${period}`,
    );
    if (!result.ok || !result.data) {
      throw new Error(result.error || 'Could not load earnings');
    }
    const d = result.data;
    const orders = d.deliveries ?? 0;
    const avg =
      d.avgPerOrder != null
        ? `₹${d.avgPerOrder}`
        : orders > 0 && d.total
        ? `₹${Math.round(d.total / orders)}`
        : '₹0';
    return {
      total: d.totalDisplay ?? `₹${d.total ?? 0}`,
      orders,
      hours: d.onlineHours != null ? `${d.onlineHours}h` : '0h',
      avgPerOrder: avg,
      breakdown: (d.breakdown ?? []).map(b => ({
        label: b.label,
        amount: b.amountDisplay ?? `₹${b.amount}`,
        purple: b.key === 'bulk' || /bulk/i.test(b.label),
      })),
      nextPayout:
        d.nextPayout?.amount != null
          ? `₹${d.nextPayout.amount}`
          : d.totalDisplay ?? `₹${d.total ?? 0}`,
      nextPayoutWhen: d.nextPayout?.dueAt
        ? new Date(d.nextPayout.dueAt).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
          })
        : '',
      nextPayoutSchedule: d.nextPayout?.scheduleDisplay ?? 'Weekly payout',
    };
  },

  async getDailyBreakdown(period = 'week') {
    const limit = period === 'today' ? 1 : period === 'month' ? 31 : 7;
    const result = await request<{history: EarningsHistoryDayDto[]}>(
      `/picker/wallet/history?period=${period}&limit=${limit}`,
    );
    if (!result.ok) {
      throw new Error(result.error || 'Could not load earnings history');
    }
    const history = result.data?.history;
    if (!Array.isArray(history)) {
      return [];
    }
    return history.map(h => ({
      day: h.day ?? '',
      date: h.dateDisplay ?? h.date ?? '',
      orders: h.orders ?? 0,
      hours:
        h.hours ??
        (h.hoursDecimal != null ? `${h.hoursDecimal}h` : '0h'),
      amount: String(
        h.amount ??
        (h.amountValue != null ? `₹${h.amountValue}` : '₹0'),
      ),
    }));
  },

  async getHistory(type = 'all') {
    const result = await request<{orders: HistoryOrderDto[]}>(
      `/picker/shared-orders/completed?type=${type}`,
    );
    if (!result.ok) {
      throw new Error(result.error || 'Could not load history');
    }
    const orders = result.data?.orders;
    if (!Array.isArray(orders)) {
      return [];
    }
    return orders.map(o => ({
      id: o.id,
      type: o.type ?? 'standard',
      time: o.time ?? o.deliveredAt ?? '',
      addr: o.addr ?? '',
      num: o.num?.startsWith('#') ? o.num : `#${o.num}`,
      items: o.items ?? 0,
      dist: o.dist ?? (o.distanceKm != null ? `${o.distanceKm} km` : ''),
      payout: o.payout ?? 0,
    }));
  },

  async getCashSummary() {
    return request<CashSummaryDto>('/picker/cash/summary');
  },

  async getCashTransactions() {
    const result = await request<{transactions: CashTxnDto[]}>(
      '/picker/cash/transactions',
    );
    if (!result.ok) {
      throw new Error(result.error || 'Could not load cash transactions');
    }
    return Array.isArray(result.data?.transactions)
      ? result.data.transactions
      : [];
  },

  async startFloatDeposit(amount, method) {
    return request<FloatDepositSessionDto>('/picker/cash/deposits/session', {
      method: 'POST',
      body: JSON.stringify({amount, method}),
    });
  },

  async completeFloatDeposit(orderId, txnId, response) {
    return request<FloatDepositCompleteDto>('/picker/cash/deposits/complete', {
      method: 'POST',
      body: JSON.stringify({orderId, txnId, response}),
    });
  },

  async floatDepositStatus(orderId) {
    return request<FloatDepositStatusDto>(
      `/picker/cash/deposits/status?orderId=${encodeURIComponent(orderId)}`,
    );
  },

  async getWallet() {
    return request<WalletBalanceDto>('/picker/wallet');
  },

  async getWalletTransactions(page = 1, limit = 20) {
    return request<WalletTransactionDto[]>(
      `/picker/wallet/transactions?page=${page}&limit=${limit}`,
    );
  },

  async getEarningsDashboard() {
    const result = await request<EarningsDashboard>('/picker/wallet/earnings-dashboard');
    if (!result.ok || !result.data) {
      throw new Error(result.error || 'Could not load earnings');
    }
    return result.data;
  },

  withdraw(amount: number, idempotencyKey: string) {
    return request<{id: string; status: string; amount: number; availableBalance: number}>(
      '/picker/wallet/withdraw',
      {method: 'POST', body: JSON.stringify({amount, idempotencyKey})},
    );
  },
};
