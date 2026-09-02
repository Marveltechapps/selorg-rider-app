import {BULK_ORDERS, BULK_BATCH_ID} from '../../mock';
import type {BulkOrder} from '../../types';
import {mockDelay} from './client';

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
  getBatch: () => mockDelay({id: BULK_BATCH_ID, orders: BULK_ORDERS}),
  loadBag: () => mockDelay({ok: true}),
  startDelivery: () => mockDelay({ok: true}),
  markDelivered: () => mockDelay({ok: true}),
  markFailed: () => mockDelay({ok: true}),
};
