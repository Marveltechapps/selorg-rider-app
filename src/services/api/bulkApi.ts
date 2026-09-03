import type {BulkOrder} from '../../types';
import {request} from './client';

export interface BulkApi {
  getBatch(): Promise<{id: string; orders: BulkOrder[]}>;
  loadBag(bag: string): Promise<{ok: true}>;
  startDelivery(): Promise<{ok: true}>;
  markDelivered(stopIdx: number): Promise<{ok: true}>;
  markFailed(
    stopIdx: number,
    reason: string,
    note?: string,
  ): Promise<{ok: true}>;
}

export const bulkApi: BulkApi = {
  async getBatch() {
    const result = await request<{id: string; orders: BulkOrder[]}>(
      '/picker/bulk/batch',
    );
    return result.data ?? {id: '', orders: []};
  },

  async loadBag(bag) {
    await request('/picker/bulk/bag/load', {
      method: 'POST',
      body: JSON.stringify({bag}),
    });
    return {ok: true};
  },

  async startDelivery() {
    await request('/picker/bulk/start', {method: 'POST'});
    return {ok: true};
  },

  async markDelivered(stopIdx) {
    await request(`/picker/bulk/stops/${stopIdx}/deliver`, {method: 'POST'});
    return {ok: true};
  },

  async markFailed(stopIdx, reason, note) {
    await request(`/picker/bulk/stops/${stopIdx}/fail`, {
      method: 'POST',
      body: JSON.stringify({reason, note}),
    });
    return {ok: true};
  },
};
