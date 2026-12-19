import type {
  BulkBatchStatus,
  BulkOrder,
  BulkStopPhase,
  BulkStopStatus,
  HistoryEntry,
} from '../../types';
import type {
  BulkBatchDto,
  BulkBatchListItemDto,
  BulkBatchSummaryDto,
  BulkStopDto,
  BulkStopResultDto,
  ProofPhotoDto,
} from '../../types/api';
import {request, requestMultipart, type ApiResult} from './client';

const PHASE_FROM_API: Record<string, BulkStopPhase> = {
  to_nav: 'toNav',
  navigating: 'navigating',
  arrived: 'arrived',
};

function stopIdOf(stop: BulkStopDto): string {
  return stop.stopId || stop.id;
}

function mapStop(stop: BulkStopDto): BulkOrder & {id: string} {
  return {
    id: stopIdOf(stop),
    customer: stop.customer ?? 'Customer',
    num: stop.num ?? '',
    addr: stop.addr ?? '',
    bag: stop.bag ?? '',
    dist: stop.dist ?? '',
    eta: stop.eta ?? '',
    items: stop.items ?? 0,
    orderId: stop.orderId,
    latitude: stop.latitude ?? null,
    longitude: stop.longitude ?? null,
    paymentMode: stop.paymentMode,
    codAmount: stop.codAmount ?? null,
    // phone intentionally omitted — never stored in state
  };
}

export interface BulkSummaryView {
  distance: string;
  duration: string;
  earning: number;
}

export interface BulkBatchStatePatch {
  bulkBatchId: string;
  bulkOrders: Array<BulkOrder & {id: string}>;
  bulkHubName: string;
  bulkSummary: BulkSummaryView;
  bulkBatchStatus: BulkBatchStatus;
  bulkLoaded: Record<string, boolean>;
  bulkStatuses: Record<number, BulkStopStatus>;
  bulkStopPhase: BulkStopPhase;
}

function formatMinutes(m?: number | null): string {
  if (m == null) {
    return '—';
  }
  const h = Math.floor(m / 60);
  const min = m % 60;
  return h > 0 ? `${h}h ${min}m` : `${min}m`;
}

/** Distance / duration / earnings for BulkComplete and bulk history detail. */
export function summaryView(s?: BulkBatchSummaryDto | null): BulkSummaryView {
  const t = s?.totals;
  return {
    distance:
      t?.distanceDisplay ||
      (t?.distanceKm != null ? `${t.distanceKm} km` : '—'),
    duration: t?.durationDisplay || formatMinutes(t?.durationMinutes),
    earning: Math.round(s?.earnings?.total ?? 0),
  };
}

/** Summary from a deliver/fail response — present only when that stop closed the batch. */
export function completedSummaryFrom(data: unknown): BulkSummaryView | null {
  const summary = (data as BulkStopResultDto | null)?.batch?.summary;
  return summary ? summaryView(summary) : null;
}

/** Map a batch DTO into store fields for bulk screens. */
export function batchToStatePatch(batch: BulkBatchDto): BulkBatchStatePatch {
  const orders = (batch.orders || []).map(mapStop);
  const bulkLoaded: Record<string, boolean> = {};
  const bulkStatuses: Record<number, BulkStopStatus> = {};

  (batch.orders || []).forEach((stop, i) => {
    if (stop.bag) {
      bulkLoaded[stop.bag] = !!stop.bagLoaded;
    }
    const st = stop.status as BulkStopStatus | undefined;
    if (st === 'delivered' || st === 'failed') {
      bulkStatuses[i] = st;
    }
  });

  const status = (batch.status as BulkBatchStatus) || 'assigned';
  const bulkStopPhase =
    batch.currentStopPhase != null
      ? PHASE_FROM_API[batch.currentStopPhase] ?? 'toNav'
      : 'toNav';

  return {
    bulkBatchId: batch.id,
    bulkOrders: orders,
    bulkHubName: batch.hub?.name || '',
    bulkSummary: {
      distance:
        batch.totals?.distanceKm != null ? `${batch.totals.distanceKm} km` : '—',
      duration: '—',
      earning: Math.round(batch.earnings?.total ?? 0),
    },
    bulkBatchStatus: status,
    bulkLoaded,
    bulkStatuses,
    bulkStopPhase,
  };
}

export interface BulkApi {
  getBatch(batchId?: string): Promise<ApiResult<BulkBatchDto>>;
  loadBag(
    bag: string,
    batchId?: string,
    loaded?: boolean,
  ): Promise<ApiResult<{bag: string; loaded: boolean; allLoaded?: boolean}>>;
  startDelivery(
    batchId?: string,
  ): Promise<ApiResult<{batchId: string; status: string; currentStopId?: string}>>;
  arrive(
    stopId: string,
    phase: 'navigating' | 'arrived',
    location?: {latitude: number; longitude: number},
  ): Promise<ApiResult<{stopId: string; phase: string}>>;
  uploadProofPhoto(
    stopId: string,
    photoUri: string,
    meta?: {mimeType?: string; fileName?: string},
  ): Promise<ApiResult<ProofPhotoDto>>;
  markDelivered(
    stopId: string,
    body?: {
      photoId?: string;
      otp?: string;
      codCollected?: number;
      photo?: boolean;
      location?: {latitude: number; longitude: number};
    },
  ): Promise<ApiResult<unknown>>;
  markFailed(
    stopId: string,
    reason: string,
    note?: string,
    photoId?: string,
  ): Promise<ApiResult<unknown>>;
  listBatches(): Promise<BulkBatchListItemDto[]>;
  getBatchDetail(batchId: string): Promise<ApiResult<BulkBatchSummaryDto>>;
  mapOrders(batch: BulkBatchDto): Array<BulkOrder & {id: string}>;
}

export const bulkApi: BulkApi = {
  async getBatch(batchId) {
    const q = batchId ? `?batchId=${encodeURIComponent(batchId)}` : '';
    return request<BulkBatchDto>(`/picker/bulk/batch${q}`);
  },

  async loadBag(bag, batchId, loaded = true) {
    return request('/picker/bulk/bag/load', {
      method: 'POST',
      body: JSON.stringify({bag, batchId, loaded}),
    });
  },

  async startDelivery(batchId) {
    return request('/picker/bulk/start', {
      method: 'POST',
      body: JSON.stringify({batchId}),
      idempotent: true,
    });
  },

  async arrive(stopId, phase, location) {
    return request(`/picker/bulk/stops/${stopId}/arrive`, {
      method: 'POST',
      body: JSON.stringify({phase, ...(location ? {location} : {})}),
    });
  },

  async uploadProofPhoto(stopId, photoUri, meta) {
    const form = new FormData();
    form.append('photo', {
      uri: photoUri,
      type: meta?.mimeType || 'image/jpeg',
      name: meta?.fileName || `bulk-pod-${stopId}.jpg`,
    } as unknown as Blob);
    return requestMultipart<ProofPhotoDto>(
      `/picker/bulk/stops/${stopId}/proof-photo`,
      form,
    );
  },

  async markDelivered(stopId, body) {
    return request(`/picker/bulk/stops/${stopId}/deliver`, {
      method: 'POST',
      body: JSON.stringify(body ?? {photo: true}),
      idempotent: true,
    });
  },

  async markFailed(stopId, reason, note, photoId) {
    return request(`/picker/bulk/stops/${stopId}/fail`, {
      method: 'POST',
      body: JSON.stringify({reason, note, photoId}),
      idempotent: true,
    });
  },

  async listBatches() {
    const result = await request<{batches: BulkBatchListItemDto[]}>(
      '/picker/bulk/batches?status=completed',
    );
    if (!result.ok) {
      throw new Error(result.error || 'Could not load bulk history');
    }
    return Array.isArray(result.data?.batches) ? result.data.batches : [];
  },

  async getBatchDetail(batchId) {
    return request<BulkBatchSummaryDto>(`/picker/bulk/batches/${batchId}`);
  },

  mapOrders(batch) {
    return (batch.orders || []).map(mapStop);
  },
};

/** Map bulk history list items into HistoryEntry-like rows for HistoryScreen. */
export function mapBulkHistory(
  batches: BulkBatchListItemDto[],
): Array<HistoryEntry & {id: string; type: 'bulk'}> {
  return batches.map(b => ({
    id: b.id,
    type: 'bulk' as const,
    time: b.whenDisplay ?? b.completedAt ?? '',
    addr: b.route ?? b.summaryLine ?? 'Bulk route',
    num: b.id,
    items: b.orders ?? 0,
    dist: b.distanceKm != null ? `${b.distanceKm} km` : '',
    payout: b.earnings ?? 0,
  }));
}
