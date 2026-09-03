import type {Order, OrderItem} from '../../types';
import {request} from './client';

export interface OrderApi {
  listAvailable(): Promise<Order[]>;
  getBagItems(orderId: string): Promise<OrderItem[]>;
  accept(orderId: string): Promise<{ok: true}>;
  confirmPickup(orderId: string): Promise<{ok: true}>;
  confirmDelivery(orderId: string, otp: string, photo?: boolean): Promise<{ok: true} | {ok: false; error: string}>;
  cancel(orderId: string, reason: string, note?: string): Promise<{ok: true}>;
}

export const orderApi: OrderApi = {
  async listAvailable() {
    const result = await request<{orders: Order[]}>('/picker/shared-orders/assignorders');
    const orders = result.data?.orders;
    return Array.isArray(orders) ? orders : [];
  },

  async getBagItems(orderId) {
    const result = await request<{items: OrderItem[]}>(`/picker/shared-orders/${orderId}`);
    const items = result.data?.items;
    return Array.isArray(items) ? items : [];
  },

  async accept(orderId) {
    await request(`/picker/shared-orders/${orderId}/status`, {
      method: 'PUT',
      body: JSON.stringify({status: 'accepted'}),
    });
    return {ok: true};
  },

  async confirmPickup(orderId) {
    await request(`/picker/shared-orders/${orderId}/status`, {
      method: 'PUT',
      body: JSON.stringify({status: 'picked_up'}),
    });
    return {ok: true};
  },

  async confirmDelivery(orderId, otp, photo) {
    const result = await request(`/picker/shared-orders/${orderId}/complete`, {
      method: 'POST',
      body: JSON.stringify({otp, photo: photo ?? false}),
    });
    if (!result.ok) {
      return {ok: false as const, error: result.error ?? 'Delivery failed'};
    }
    return {ok: true as const};
  },

  async cancel(orderId, reason, note) {
    await request(`/picker/shared-orders/${orderId}/status`, {
      method: 'PUT',
      body: JSON.stringify({status: 'cancelled', reason, note}),
    });
    return {ok: true};
  },
};
