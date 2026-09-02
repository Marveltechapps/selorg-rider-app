import {ORDERS, ORDER_ITEMS} from '../../mock';
import type {Order, OrderItem} from '../../types';
import {mockDelay} from './client';

export interface OrderApi {
  listAvailable(): Promise<Order[]>;
  getBagItems(orderId: string): Promise<OrderItem[]>;
  accept(orderId: string): Promise<{ok: true}>;
  confirmPickup(orderId: string): Promise<{ok: true}>;
  confirmDelivery(orderId: string, photo: boolean): Promise<{ok: true}>;
  cancel(orderId: string, reason: string, note?: string): Promise<{ok: true}>;
}

export const orderApi: OrderApi = {
  listAvailable: () => mockDelay(ORDERS),
  getBagItems: () => mockDelay(ORDER_ITEMS),
  accept: () => mockDelay({ok: true}),
  confirmPickup: () => mockDelay({ok: true}),
  confirmDelivery: () => mockDelay({ok: true}),
  cancel: () => mockDelay({ok: true}),
};
