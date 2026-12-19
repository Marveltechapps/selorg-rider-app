import type {LatLngPoint, Order} from '../types';
import type {HubDto, OrderDetailDto} from '../types/api';

/**
 * Hubs as the server last reported them (GET /picker/work-locations).
 * Refreshed on login, app resume and on the `hub:updated` /
 * `workforce:hub-changed` socket events, so a dark store moved in the admin
 * dashboard moves here too. The old fallback was a hard-coded mock list,
 * which pinned riders to stale coordinates.
 */
let liveHubs: HubDto[] = [];

export function setLiveHubs(hubs: HubDto[] | null | undefined): void {
  liveHubs = Array.isArray(hubs) ? hubs : [];
}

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

/** Hub pin from the given HubDto, else from the live hub list. */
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
  const geo = hubDto?.location?.coordinates;
  if (geo && geo.length >= 2) {
    const fromGeo = toLatLng(geo[1], geo[0]);
    if (fromGeo) {
      return fromGeo;
    }
  }
  if (!hubId || hubDto) {
    return null;
  }
  const live = liveHubs.find(h => (h.id || h._id || h.code || '') === hubId);
  return live ? hubLatLng(hubId, live) : null;
}

/** Darkstore pin from the work-location list when the order itself has no coords. */
export function pinFromHubs(
  hubs: HubDto[] | null | undefined,
  hubId?: string | null,
  pickupName?: string | null,
): LatLngPoint | null {
  if (!hubs?.length) {
    return null;
  }
  const id = String(hubId || '').trim();
  const name = String(pickupName || '').trim().toLowerCase();
  const match =
    (id
      ? hubs.find(h => (h.id || h._id || h.code || '') === id)
      : undefined) ||
    (name
      ? hubs.find(h => h.name.trim().toLowerCase() === name)
      : undefined) ||
    null;
  if (!match) {
    return null;
  }
  return hubLatLng(match.id || match._id || match.code, match);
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
        location?: {coordinates?: number[]};
      }
    | undefined;
  let pickupCoords = order.pickupCoords;
  const listed = detail as OrderDetailDto & {
    pickupLatitude?: number | null;
    pickupLongitude?: number | null;
  };
  pickupCoords =
    toLatLng(listed.pickupLatitude ?? null, listed.pickupLongitude ?? null) ??
    pickupCoords;
  if (pickupObj && typeof pickupObj === 'object') {
    const geo = pickupObj.location?.coordinates;
    pickupCoords =
      toLatLng(
        pickupObj.latitude ?? pickupObj.lat ?? (geo ? geo[1] : null),
        pickupObj.longitude ?? pickupObj.lng ?? (geo ? geo[0] : null),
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
