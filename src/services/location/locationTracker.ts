import {Alert, PermissionsAndroid, Platform} from 'react-native';
import {brandConfig} from '../../brands';
import Geolocation, {
  type GeolocationResponse,
  type GeolocationError,
} from '@react-native-community/geolocation';
import {locationApi, type LocationPing} from '../api/locationApi';
import {getAppConfig} from '../../config/appConfig';

export type GpsPoint = {
  latitude: number;
  longitude: number;
  accuracy?: number;
  speed?: number;
  heading?: number;
};

let watchId: number | null = null;
let pingTimer: ReturnType<typeof setInterval> | null = null;
let lastPoint: GpsPoint | null = null;
let nextPingMs = getAppConfig().locationPingSeconds * 1000;
let context: {orderId?: string; batchId?: string} = {};
let sharingEnabled = true;
let backgroundEnabled = false;

function applyGeolocationConfig(background: boolean): void {
  try {
    Geolocation.setRNConfiguration({
      skipPermissionRequests: false,
      // iOS: 'always' is required for updates while the app is backgrounded.
      authorizationLevel: background ? 'always' : 'whenInUse',
      enableBackgroundLocationUpdates: background,
      locationProvider: 'auto',
    });
  } catch {
    // Native module may be unavailable until a rebuild; never crash app startup.
  }
}

applyGeolocationConfig(false);

/**
 * Switched on when the rider goes on duty, alongside the foreground service.
 * Without this the OS suspends GPS updates as soon as the app is backgrounded,
 * so the rider's position freezes at wherever they last had the app open.
 *
 * Re-applies the watch so the new configuration takes effect immediately.
 */
export function setBackgroundLocationEnabled(enabled: boolean): void {
  if (backgroundEnabled === enabled) {
    return;
  }
  backgroundEnabled = enabled;
  applyGeolocationConfig(enabled);
  if (watchId != null) {
    // Restart the watch so the updated background config is picked up.
    stopLocationTracking();
    void startLocationTracking();
  }
}

const ACTIVE_ORDER_PING_MS = 5000;

export function setLocationContext(next: {orderId?: string; batchId?: string}): void {
  const hadOrder = Boolean(context.orderId || context.batchId);
  context = next;
  const hasOrder = Boolean(context.orderId || context.batchId);
  if (hadOrder === hasOrder || watchId == null) {
    return;
  }
  nextPingMs = hasOrder
    ? ACTIVE_ORDER_PING_MS
    : getAppConfig().locationPingSeconds * 1000;
  schedulePings();
  if (hasOrder && lastPoint) {
    void sendPing(lastPoint);
  }
}

export function setLocationSharingEnabled(enabled: boolean): void {
  sharingEnabled = enabled;
  if (!enabled) {
    stopLocationTracking();
  }
}

export async function requestLocationPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return new Promise(resolve => {
      Geolocation.requestAuthorization(
        () => resolve(true),
        () => resolve(false),
      );
    });
  }
  const fine = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    {
      title: 'Location permission',
      message: `${brandConfig.name} uses your location to assign nearby hubs and track active deliveries.`,
      buttonPositive: 'Allow',
      buttonNegative: 'Deny',
    },
  );
  if (fine !== PermissionsAndroid.RESULTS.GRANTED) {
    return false;
  }
  if (backgroundEnabled) {
    await requestBackgroundLocationPermission();
  }
  // Background location is a bonus: foreground tracking still works without it.
  return true;
}

/**
 * Android 10+ requires "Allow all the time" as a second, separate prompt, and
 * only after foreground location is already granted. Android 11+ will not show
 * a dialog at all — it deep-links to Settings — so a denial here is expected
 * and must not block tracking.
 */
export async function requestBackgroundLocationPermission(): Promise<boolean> {
  if (Platform.OS !== 'android' || Number(Platform.Version) < 29) {
    return true;
  }
  try {
    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACCESS_BACKGROUND_LOCATION,
      {
        title: 'Allow location all the time',
        message:
          'To keep receiving orders while the app is closed or your screen is off, set location access to "Allow all the time".',
        buttonPositive: 'Allow',
        buttonNegative: 'Not now',
      },
    );
    return granted === PermissionsAndroid.RESULTS.GRANTED;
  } catch {
    return false;
  }
}

function toPoint(pos: GeolocationResponse): GpsPoint {
  return {
    latitude: pos.coords.latitude,
    longitude: pos.coords.longitude,
    accuracy: pos.coords.accuracy ?? undefined,
    speed:
      pos.coords.speed != null && pos.coords.speed >= 0
        ? pos.coords.speed
        : undefined,
    heading:
      pos.coords.heading != null && pos.coords.heading >= 0
        ? pos.coords.heading
        : undefined,
  };
}

export function getLastGpsPoint(): GpsPoint | null {
  return lastPoint;
}

type WatchOptions = {
  enableHighAccuracy: boolean;
  distanceFilter: number;
  interval: number;
  fastestInterval: number;
};

function startWatch(
  onPoint: (point: GpsPoint) => void,
  options: WatchOptions,
): number {
  return Geolocation.watchPosition(
    pos => {
      const point = toPoint(pos);
      lastPoint = point;
      onPoint(point);
    },
    () => {
      // Keep last known point; LiveMap still renders the destination pin.
    },
    options,
  );
}

/** High-frequency GPS watch for live maps. Independent of ping tracking. */
export function watchGps(onPoint: (point: GpsPoint) => void): () => void {
  let gotFix = false;
  const publish = (point: GpsPoint) => {
    gotFix = true;
    onPoint(point);
  };
  let id = startWatch(publish, {
    enableHighAccuracy: true,
    distanceFilter: 5,
    interval: 2000,
    fastestInterval: 1000,
  });
  // If the GPS chip never answers (indoors), fall back to network location
  // so the rider marker still moves instead of staying blank.
  const fallback = setTimeout(() => {
    if (gotFix) {
      return;
    }
    Geolocation.clearWatch(id);
    id = startWatch(publish, {
      enableHighAccuracy: false,
      distanceFilter: 8,
      interval: 3000,
      fastestInterval: 1500,
    });
  }, 8000);
  return () => {
    clearTimeout(fallback);
    Geolocation.clearWatch(id);
  };
}

function readPosition(enableHighAccuracy: boolean, timeout: number): Promise<GpsPoint> {
  return new Promise((resolve, reject) => {
    Geolocation.getCurrentPosition(
      pos => {
        const point = toPoint(pos);
        lastPoint = point;
        resolve(point);
      },
      (err: GeolocationError) => {
        reject(new Error(err.message || 'Could not read GPS'));
      },
      {
        enableHighAccuracy,
        timeout,
        maximumAge: 10000,
      },
    );
  });
}

export function getCurrentPosition(): Promise<GpsPoint> {
  return readPosition(true, 12000).catch(() => readPosition(false, 12000));
}

function schedulePings(): void {
  if (pingTimer) {
    clearInterval(pingTimer);
  }
  const tick = () => {
    if (lastPoint) {
      void sendPing(lastPoint);
    }
  };
  pingTimer = setInterval(tick, nextPingMs);
}

async function sendPing(point: GpsPoint): Promise<void> {
  if (!sharingEnabled) {
    return;
  }
  const body: LocationPing = {
    latitude: point.latitude,
    longitude: point.longitude,
    accuracy: point.accuracy,
    speed: point.speed,
    heading: point.heading,
    recordedAt: new Date().toISOString(),
    orderId: context.orderId,
    batchId: context.batchId,
  };
  const result = await locationApi.track(body);
  if (!result.ok) {
    if (result.appCode === 'LOCATION_SHARING_DISABLED') {
      sharingEnabled = false;
      stopLocationTracking();
    }
    return;
  }
  if (result.data?.nextPingSeconds && result.data.nextPingSeconds > 0) {
    const requested = result.data.nextPingSeconds * 1000;
    const ms = context.orderId || context.batchId
      ? Math.min(requested, ACTIVE_ORDER_PING_MS)
      : requested;
    if (ms !== nextPingMs) {
      nextPingMs = ms;
      if (watchId != null) {
        schedulePings();
      }
    }
  }
}

export async function startLocationTracking(): Promise<void> {
  if (!sharingEnabled || watchId != null) {
    return;
  }
  const allowed = await requestLocationPermission();
  if (!allowed) {
    return;
  }
  if (context.orderId || context.batchId) {
    nextPingMs = ACTIVE_ORDER_PING_MS;
  }
  watchId = Geolocation.watchPosition(
    pos => {
      lastPoint = toPoint(pos);
    },
    () => {
      // Keep last known point; next ping uses it if available.
    },
    {
      enableHighAccuracy: true,
      distanceFilter: 10,
      interval: 5000,
      fastestInterval: 2000,
    },
  );
  schedulePings();
  void getCurrentPosition()
    .then(point => {
      lastPoint = point;
      return sendPing(point);
    })
    .catch(() => {
      // Permission/GPS failure is reported by enableAndReadGps; pings wait for a fix.
    });
}

export function stopLocationTracking(): void {
  if (watchId != null) {
    Geolocation.clearWatch(watchId);
    watchId = null;
  }
  if (pingTimer) {
    clearInterval(pingTimer);
    pingTimer = null;
  }
}

export async function enableAndReadGps(): Promise<GpsPoint> {
  const allowed = await requestLocationPermission();
  if (!allowed) {
    Alert.alert(
      'Location required',
      'Allow location access in Settings to continue. GPS is not simulated.',
    );
    throw new Error('Location permission denied');
  }
  return getCurrentPosition();
}
