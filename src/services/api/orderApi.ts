import type {Order, OrderItem} from '../../types';
import type {
  CompleteDeliveryDto,
  OrderDetailDto,
  OrderListItemDto,
  OrderStatusUpdateDto,
  ProofPhotoDto,
} from '../../types/api';
import {environment} from '../../config/environment';
import {
  dummyBagItems,
  dummyOrderById,
  dummyOrdersForHub,
  isDummyOrderId,
} from '../../mock/orders';
import {request, requestMultipart, type ApiResult} from './client';

function isMockOrder(orderId: string): boolean {
  return environment.useMockData && isDummyOrderId(orderId);
}

function mockOk<T>(data: T): ApiResult<T> {
  return {ok: true, data, status: 200};
}

export function mapOrder(dto: OrderListItemDto): Order {
  return {
    id: dto.id,
    num: dto.num?.startsWith('#') ? dto.num : `#${dto.num}`,
    raw: dto.raw ?? String(dto.num ?? '').replace(/\D/g, ''),
    payout: dto.payout ?? 0,
    pickup: dto.pickup ?? '',
    bay: dto.bay ?? '',
    deliver: dto.deliver ?? '',
    distance:
      dto.distance ??
      (dto.distanceKm != null ? `${dto.distanceKm} km` : ''),
    pickupDistance:
      dto.pickupDistance ??
      (dto.pickupDistanceKm != null ? `${dto.pickupDistanceKm} km` : ''),
    // Carrying the drop coordinates in the list means the Nav map can pin the
    // customer immediately, instead of showing an empty map until the
    // order-detail request comes back.
    ...(() => {
      const latitude = Number(dto.deliverLatitude);
      const longitude = Number(dto.deliverLongitude);
      return Number.isFinite(latitude) &&
        Number.isFinite(longitude) &&
        !(latitude === 0 && longitude === 0)
        ? {deliverCoords: {latitude, longitude}}
        : {};
    })(),
    ...(() => {
      const latitude = Number(dto.pickupLatitude);
      const longitude = Number(dto.pickupLongitude);
      return Number.isFinite(latitude) &&
        Number.isFinite(longitude) &&
        !(latitude === 0 && longitude === 0)
        ? {pickupCoords: {latitude, longitude}}
        : {};
    })(),
    time:
      dto.time ??
      (dto.etaMinutes != null ? `${dto.etaMinutes} min` : ''),
    items: typeof dto.items === 'number' ? dto.items : 0,
    priority: !!dto.priority,
    riderStage: dto.riderStage,
    assignedToMe: !!dto.assignedToMe,
    paymentMode: dto.paymentMode === 'cod' ? 'cod' : dto.paymentMode === 'prepaid' ? 'prepaid' : undefined,
    codAmount: dto.codAmount ?? null,
    deliveryNote: dto.deliveryNote ?? undefined,
    tip: dto.tip ?? null,
    placedAt: dto.placedAt ?? null,
    acceptedAt: dto.acceptedAt ?? null,
    deliveryDeadlineAt: dto.deliveryDeadlineAt ?? null,
  };
}

function extractItems(detail: OrderDetailDto): OrderItem[] {
  if (Array.isArray(detail.itemsList)) {
    return detail.itemsList.map(i => ({
      name: i.name,
      qty: i.qty,
      image: i.image || null,
    }));
  }
  if (Array.isArray(detail.items)) {
    return detail.items.map(i => ({
      name: i.name,
      qty: i.qty ?? i.quantity ?? '1',
      image: i.image || null,
    }));
  }
  return [];
}

export interface OrderApi {
  listAvailable(
    scope?: 'available' | 'mine' | 'all',
    hubId?: string | null,
  ): Promise<Order[]>;
  getOrderDetail(orderId: string): Promise<ApiResult<OrderDetailDto>>;
  getBagItems(orderId: string): Promise<OrderItem[]>;
  accept(orderId: string): Promise<ApiResult<OrderStatusUpdateDto>>;
  markArrivedAtStore(orderId: string): Promise<ApiResult<OrderStatusUpdateDto>>;
  confirmPickup(
    orderId: string,
    itemsVerified?: boolean,
  ): Promise<ApiResult<OrderStatusUpdateDto>>;
  uploadProofPhoto(
    orderId: string,
    photoUri: string,
    meta?: {latitude?: number; longitude?: number; mimeType?: string; fileName?: string},
  ): Promise<ApiResult<ProofPhotoDto>>;
  confirmDelivery(
    orderId: string,
    otp: string,
    opts?: {
      photo?: boolean;
      photoId?: string;
      codCollected?: number;
      noContactDelivery?: boolean;
      location?: {latitude: number; longitude: number};
    },
  ): Promise<ApiResult<CompleteDeliveryDto>>;
  cancel(
    orderId: string,
    reason: string,
    note?: string,
  ): Promise<ApiResult<OrderStatusUpdateDto>>;
  requestCall(orderId: string): Promise<ApiResult<{callSid: string; status: string}>>;
}

/** Deduplicate by order id — keeps first occurrence. */
export function dedupeOrdersById(orders: Order[]): Order[] {
  const seen = new Set<string>();
  const out: Order[] = [];
  for (const order of orders) {
    const id = String(order.id || '').trim();
    if (!id || seen.has(id)) {
      continue;
    }
    seen.add(id);
    out.push(order);
  }
  return out;
}

export const orderApi: OrderApi = {
  async listAvailable(scope = 'all', hubId) {
    if (environment.useMockData) {
      return dummyOrdersForHub(hubId);
    }
    // Hub is enforced server-side from the rider profile (currentLocationId).
    // limit=50 is the API max so busy dark stores are not truncated at 20.
    const result = await request<{
      orders: OrderListItemDto[];
      total?: number;
    }>(`/picker/shared-orders/assignorders?scope=${scope}&page=1&limit=50`);
    if (!result.ok) {
      throw new Error(result.error || 'Could not load orders');
    }
    const orders = result.data?.orders;
    return dedupeOrdersById(
      Array.isArray(orders) ? orders.map(mapOrder) : [],
    );
  },

  async getOrderDetail(orderId) {
    if (isMockOrder(orderId)) {
      const order = dummyOrderById(orderId);
      return mockOk({
        id: order.id,
        num: order.num,
        raw: order.raw,
        payout: order.payout,
        bay: order.bay,
        deliver: order.deliver,
        distance: order.distance,
        time: order.time,
        items: order.items,
        priority: order.priority,
        itemsList: dummyBagItems(orderId),
        customer: {
          name: order.customerName || 'Customer',
        },
        delivery: order.deliverCoords
          ? {
              address: order.deliver,
              lat: order.deliverCoords.latitude,
              lng: order.deliverCoords.longitude,
              latitude: order.deliverCoords.latitude,
              longitude: order.deliverCoords.longitude,
            }
          : {address: order.deliver},
        pickup: order.pickupCoords
          ? {
              name: order.pickup,
              latitude: order.pickupCoords.latitude,
              longitude: order.pickupCoords.longitude,
            }
          : order.pickup,
      } as OrderDetailDto);
    }
    return request<OrderDetailDto>(`/picker/shared-orders/${orderId}`);
  },

  async getBagItems(orderId) {
    if (isMockOrder(orderId)) {
      return dummyBagItems(orderId);
    }
    const result = await request<OrderDetailDto>(
      `/picker/shared-orders/${orderId}`,
    );
    if (!result.ok || !result.data) {
      return [];
    }
    return extractItems(result.data);
  },

  async accept(orderId) {
    if (isMockOrder(orderId)) {
      return mockOk({
        id: orderId,
        status: 'accepted',
        riderStage: 'accepted',
        updatedAt: new Date().toISOString(),
      });
    }
    return request<OrderStatusUpdateDto>(
      `/picker/shared-orders/${orderId}/status`,
      {
        method: 'PUT',
        body: JSON.stringify({status: 'accepted'}),
        idempotent: true,
      },
    );
  },

  /**
   * Rider is physically at the darkstore. Shows the picker on the HSD device
   * that someone is waiting, and starts the wait-time clock.
   */
  async markArrivedAtStore(orderId) {
    if (isMockOrder(orderId)) {
      return mockOk({
        id: orderId,
        status: 'at_store',
        riderStage: 'at_store',
        updatedAt: new Date().toISOString(),
      });
    }
    return request<OrderStatusUpdateDto>(
      `/picker/shared-orders/${orderId}/status`,
      {
        method: 'PUT',
        body: JSON.stringify({status: 'at_store'}),
        idempotent: true,
      },
    );
  },

  async confirmPickup(orderId, itemsVerified = true) {
    if (isMockOrder(orderId)) {
      return mockOk({
        id: orderId,
        status: 'picked_up',
        riderStage: 'picked_up',
        updatedAt: new Date().toISOString(),
      });
    }
    return request<OrderStatusUpdateDto>(
      `/picker/shared-orders/${orderId}/status`,
      {
        method: 'PUT',
        body: JSON.stringify({status: 'picked_up', itemsVerified}),
        idempotent: true,
      },
    );
  },

  async uploadProofPhoto(orderId, photoUri, meta) {
    if (isMockOrder(orderId)) {
      return mockOk({
        photoId: `mock-photo-${orderId}`,
        url: photoUri,
        uploadedAt: new Date().toISOString(),
      } as ProofPhotoDto);
    }
    const form = new FormData();
    form.append('photo', {
      uri: photoUri,
      type: meta?.mimeType || 'image/jpeg',
      name: meta?.fileName || `pod-${orderId}.jpg`,
    } as unknown as Blob);
    if (meta?.latitude != null) {
      form.append('latitude', String(meta.latitude));
    }
    if (meta?.longitude != null) {
      form.append('longitude', String(meta.longitude));
    }
    form.append('capturedAt', new Date().toISOString());
    return requestMultipart<ProofPhotoDto>(
      `/picker/shared-orders/${orderId}/proof-photo`,
      form,
    );
  },

  async confirmDelivery(orderId, otp, opts) {
    if (isMockOrder(orderId)) {
      const order = dummyOrderById(orderId);
      return mockOk({
        orderId,
        completed: true,
        deliveredAt: new Date().toISOString(),
        summary: {
          payout: order.payout,
          tripMinutes: 12,
          distanceKm: 2.4,
          otpAccepted: !!otp,
          photo: opts?.photo ?? false,
          codCollected: opts?.codCollected,
        },
      } as CompleteDeliveryDto);
    }
    const body: Record<string, unknown> = {
      photo: opts?.photo ?? false,
    };
    if (otp && /^\d{4}$/.test(otp)) {
      body.otp = otp;
    }
    if (opts?.photoId && /^[a-f\d]{24}$/i.test(opts.photoId)) {
      body.photoId = opts.photoId;
    }
    if (opts?.codCollected != null) {
      body.codCollected = opts.codCollected;
    }
    if (opts?.noContactDelivery) {
      body.noContactDelivery = true;
    }
    if (opts?.location) {
      body.location = opts.location;
    }
    return request<CompleteDeliveryDto>(
      `/picker/shared-orders/${orderId}/complete`,
      {
        method: 'POST',
        body: JSON.stringify(body),
        idempotent: true,
      },
    );
  },

  async cancel(orderId, reason, note) {
    if (isMockOrder(orderId)) {
      return mockOk({
        id: orderId,
        status: 'cancelled',
        riderStage: 'cancelled',
        updatedAt: new Date().toISOString(),
        cancellation: {reason, note, reassigned: false},
      });
    }
    return request<OrderStatusUpdateDto>(
      `/picker/shared-orders/${orderId}/status`,
      {
        method: 'PUT',
        body: JSON.stringify({status: 'cancelled', reason, note}),
        idempotent: true,
      },
    );
  },

  async requestCall(orderId) {
    if (isMockOrder(orderId)) {
      return {
        ok: false,
        data: {callSid: '', status: 'unavailable'},
        error: 'CALL_MASKING_UNAVAILABLE',
        appCode: 'CALL_MASKING_UNAVAILABLE',
      };
    }
    return request<{callSid: string; status: string}>(
      `/picker/shared-orders/${orderId}/call-customer`,
      {method: 'POST'},
    );
  },
};
