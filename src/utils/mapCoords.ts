import type {LatLngPoint, Order} from '../types';
import type {HubDto, OrderDetailDto} from '../types/api';
import {HUBS} from '../mock/onboarding';

export function toLatLng(
  lat?: number | string | null,
  lng?: number | string | null,
): LatLngPoint | null {
  const latitude = lat == null || lat === '' ? NaN : Number(lat);
  const longitude = lng == null || lng === '' ? NaN : Number(lng);
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180 ||
    (latitude === 0 && longitude === 0)
  ) {
    return null;
  }
  return {latitude, longitude};
}

/** Hub pin from mock HUBS or API HubDto coordinates. */
export function hubLatLng(
  hubId?: string | null,
  hubDto?: HubDto | null,
): LatLngPoint | null {
  if (hubDto?.coordinates) {
    const c = hubDto.coordinates;
    const fromApi = toLatLng(
      c.latitude ?? c.lat ?? null,
      c.longitude ?? c.lng ?? null,
    );
    if (fromApi) {
      return fromApi;
    }
  }
  if (!hubId) {
    return null;
  }
  const hub = HUBS.find(h => h.id === hubId);
  return toLatLng(hub?.latitude, hub?.longitude);
}

/** Customer pin for a bulk stop, when the batch carries coordinates. */
export function stopLatLng(
  stop?: {latitude?: number | null; longitude?: number | null} | null,
): LatLngPoint | null {
  return stop ? toLatLng(stop.latitude ?? null, stop.longitude ?? null) : null;
}

/** Store destination for Travel map. */
export function pickupDestination(
  order: Order | null | undefined,
  hubId?: string | null,
): LatLngPoint | null {
  if (order?.pickupCoords) {
    return order.pickupCoords;
  }
  return hubLatLng(order?.hubId || hubId);
}

/** Customer destination for Nav map. */
export function deliverDestination(
  order: Order | null | undefined,
  detail?: OrderDetailDto | null,
): LatLngPoint | null {
  if (order?.deliverCoords) {
    return order.deliverCoords;
  }
  const d = detail?.delivery as
    | {
        lat?: number;
        lng?: number;
        latitude?: number | null;
        longitude?: number | null;
      }
    | undefined;
  if (d) {
    return toLatLng(d.latitude ?? d.lat ?? null, d.longitude ?? d.lng ?? null);
  }
  return null;
}

/** Enrich domain order with coords from order-detail API payload. */
export function applyDetailCoords(
  order: Order,
  detail: OrderDetailDto,
): Order {
  const pickupObj = detail.pickup as
    | string
    | {
        latitude?: number | null;
        longitude?: number | null;
        lat?: number;
        lng?: number;
      }
    | undefined;
  let pickupCoords = order.pickupCoords;
  if (pickupObj && typeof pickupObj === 'object') {
    pickupCoords =
      toLatLng(
        pickupObj.latitude ?? pickupObj.lat ?? null,
        pickupObj.longitude ?? pickupObj.lng ?? null,
      ) ?? pickupCoords;
  }
  const deliverCoords =
    deliverDestination(order, detail) ?? order.deliverCoords;
  const customer = detail.customer;
  const customerName =
    customer?.name || order.customerName || undefined;
  const customerMaskedPhone =
    customer?.maskedPhone || customer?.phoneMasked || order.customerMaskedPhone || undefined;
  const deliveryNote =
    (detail.delivery as {note?: string} | undefined)?.note ||
    detail.deliveryNote ||
    order.deliveryNote ||
    undefined;
  const tip = detail.tip ?? order.tip ?? null;

  return {
    ...order,
    ...(pickupCoords ? {pickupCoords} : {}),
    ...(deliverCoords ? {deliverCoords} : {}),
    ...(customerName ? {customerName} : {}),
    ...(customerMaskedPhone ? {customerMaskedPhone} : {}),
    ...(deliveryNote ? {deliveryNote} : {}),
    ...(tip != null ? {tip} : {}),
  };
}
