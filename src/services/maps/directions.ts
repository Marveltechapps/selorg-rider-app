import type {LatLng} from 'react-native-maps';
import {request} from '../api/client';

export interface RouteInfo {
  distanceText: string;
  durationText: string;
  distanceMeters: number;
  durationSeconds: number;
  points: LatLng[];
}

const cache = new Map<string, RouteInfo>();

function roundCoord(n: number): number {
  return Math.round(n * 1e4) / 1e4;
}

function cacheKey(origin: LatLng, dest: LatLng): string {
  return `${roundCoord(origin.latitude)},${roundCoord(origin.longitude)}|${roundCoord(
    dest.latitude,
  )},${roundCoord(dest.longitude)}`;
}

/** Decode a Google encoded polyline into lat/lng points. */
export function decodePolyline(encoded: string): LatLng[] {
  let index = 0;
  const len = encoded.length;
  let lat = 0;
  let lng = 0;
  const coords: LatLng[] = [];

  while (index < len) {
    let b = 0;
    let shift = 0;
    let result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlat = result & 1 ? ~(result >> 1) : result >> 1;
    lat += dlat;

    shift = 0;
    result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlng = result & 1 ? ~(result >> 1) : result >> 1;
    lng += dlng;

    coords.push({latitude: lat / 1e5, longitude: lng / 1e5});
  }
  return coords;
}

function metersBetween(a: LatLng, b: LatLng): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) *
      Math.cos(toRad(b.latitude)) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

export function movedFarEnough(
  from: LatLng | null | undefined,
  to: LatLng,
  meters = 80,
): boolean {
  if (!from) {
    return true;
  }
  return metersBetween(from, to) >= meters;
}

/** Address → pin when an order has a label but no stored coordinates. */
export async function geocodePlace(address: string): Promise<LatLng | null> {
  const query = address.trim();
  if (query.length < 3) {
    return null;
  }
  try {
    const result = await request<{latitude: number; longitude: number}>(
      `/picker/maps/geocode?address=${encodeURIComponent(query)}`,
    );
    const loc = result.data;
    if (!result.ok || loc?.latitude == null || loc.longitude == null) {
      return null;
    }
    if (!Number.isFinite(loc.latitude) || !Number.isFinite(loc.longitude)) {
      return null;
    }
    return {latitude: loc.latitude, longitude: loc.longitude};
  } catch {
    return null;
  }
}

function straightLineRoute(origin: LatLng, destination: LatLng): RouteInfo {
  const distanceMeters = metersBetween(origin, destination);
  const durationSeconds = Math.max(60, Math.round((distanceMeters / 1000) * 3 * 60));
  return {
    points: [origin, destination],
    distanceMeters,
    durationSeconds,
    distanceText:
      distanceMeters >= 1000
        ? `${(distanceMeters / 1000).toFixed(1)} km`
        : `${Math.round(distanceMeters)} m`,
    durationText: `${Math.max(1, Math.round(durationSeconds / 60))} min`,
  };
}

export async function fetchDrivingRoute(
  origin: LatLng,
  destination: LatLng,
): Promise<RouteInfo | null> {
  const id = cacheKey(origin, destination);
  const hit = cache.get(id);
  if (hit) {
    return hit;
  }
  try {
    const result = await request<{
      distanceText: string;
      durationText: string;
      distanceMeters: number;
      durationSeconds: number;
      encodedPolyline: string;
    }>('/picker/maps/directions', {
      method: 'POST',
      body: JSON.stringify({origin, destination}),
    });
    const data = result.data;
    if (!result.ok || !data?.encodedPolyline) {
      return straightLineRoute(origin, destination);
    }
    const points = decodePolyline(data.encodedPolyline);
    const info: RouteInfo = {
      points: points.length >= 2 ? points : [origin, destination],
      distanceMeters: data.distanceMeters,
      durationSeconds: data.durationSeconds,
      distanceText: data.distanceText,
      durationText: data.durationText,
    };
    cache.set(id, info);
    return info;
  } catch {
    return straightLineRoute(origin, destination);
  }
}
