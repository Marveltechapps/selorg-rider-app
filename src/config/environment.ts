import {NativeModules, Platform} from 'react-native';
import {
  API_BASE_URL as ENV_API_BASE_URL_DOT,
  APP_MODE as ENV_APP_MODE_DOT,
  DEV_API_BASE_URL as ENV_DEV_API_BASE_URL_DOT,
  GOOGLE_MAPS_API_KEY as ENV_GOOGLE_MAPS_API_KEY_DOT,
  PROD_API_BASE_URL as ENV_PROD_API_BASE_URL_DOT,
} from '@env';
import {DEV_LAN_HOSTS} from './devHosts.generated';
import {brand} from '../brand';

/**
 * Dev API host:
 * Physical Android → the LAN IP Metro already loaded JS from, then this PC's
 * current Wi‑Fi addresses. 127.0.0.1 only works while `adb reverse tcp:3333`
 * is alive; pinning it first is what produced "Network unavailable."
 * Android emulator → 10.0.2.2 (host loopback).
 *
 * Picker/Rider routes are mounted at `/api/v1/picker/*`, so the base is `/api/v1`
 * (Customer uses `/api/v1/customer`).
 *
 * Do NOT prefer hosted dev-api by default — local OTP provider config lives in
 * selorg-service/.env and only applies to the backend you actually call.
 */
const DEV_API_PORT = 3333;
const DEV_API_PATH = '/api/v1';
// Selorg: https://dev-api.selorg.com/api/v1 and https://api.selorg.com/api/v1
// (unchanged). Other brands use their own hosts and never a Selorg one.
const HOSTED_DEV_API_BASE_URL = brand.api.hostedDevBaseUrl;
const PROD_FALLBACK_API_BASE_URL = brand.api.prodFallbackBaseUrl;

const SELORG_HOST = /(^|[/.@])selorg\.com\b/i;

/**
 * A non-Selorg build must never call Selorg infrastructure, whatever its env
 * file says. Throws at startup instead of sending a request.
 */
export function assertBrandApiIsolation(
  urls: string[],
  brandId: string = brand.id,
): string[] {
  if (brandId !== 'selorg') {
    const bad = urls.filter(u => SELORG_HOST.test(u));
    if (bad.length) {
      throw new Error(
        `${brandId} build is configured to call Selorg hosts: ${bad.join(', ')}`,
      );
    }
  }
  return urls;
}

const ENV_API_BASE_URL = (ENV_API_BASE_URL_DOT as string | undefined)?.trim();
const ENV_APP_MODE = (ENV_APP_MODE_DOT as string | undefined)
  ?.trim()
  .toLowerCase();
const ENV_DEV_API_BASE_URL = (
  ENV_DEV_API_BASE_URL_DOT as string | undefined
)?.trim();
const ENV_PROD_API_BASE_URL = (
  ENV_PROD_API_BASE_URL_DOT as string | undefined
)?.trim();

function sanitizeApiBaseUrl(value?: string | null): string {
  const v = typeof value === 'string' ? value.trim() : '';
  return v.replace(/\/+$/, '');
}

function getMetroHost(): string {
  try {
    const scriptURL: string | undefined = NativeModules?.SourceCode?.scriptURL;
    if (!scriptURL) {
      return '';
    }
    const match = scriptURL.match(/^https?:\/\/([^/:?#]+)/i);
    return (match?.[1] || '').trim();
  } catch {
    return '';
  }
}

function isLoopbackHost(host: string): boolean {
  const h = host.toLowerCase();
  return h === 'localhost' || h === '127.0.0.1' || h === '0.0.0.0';
}

function isEmulatorOnlyHost(host: string): boolean {
  return host === '10.0.2.2' || host === '10.0.3.2';
}

function isAndroidEmulator(): boolean {
  if (Platform.OS !== 'android') {
    return false;
  }
  const fromNative = (NativeModules.PlatformConstants || {}) as Record<string, string>;
  const fromPlatform = (
    (Platform as unknown as {constants?: Record<string, string>}).constants || {}
  );
  const constants = {...fromNative, ...fromPlatform};
  const blob = `${constants.Fingerprint || ''} ${constants.Model || ''} ${constants.Brand || ''} ${constants.Manufacturer || ''}`.toLowerCase();
  return (
    blob.includes('generic') ||
    blob.includes('emulator') ||
    blob.includes('sdk_gphone') ||
    blob.includes('goldfish') ||
    blob.includes('ranchu')
  );
}

function localBase(host: string): string {
  return `http://${host}:${DEV_API_PORT}${DEV_API_PATH}`;
}

function hostOf(url: string): string {
  const match = url.match(/^https?:\/\/([^/:?#]+)/i);
  return (match?.[1] || '').trim();
}

function getDevApiCandidates(): string[] {
  const metroHost = getMetroHost();
  const preferred: string[] = [];

  const add = (raw?: string | null) => {
    const url = sanitizeApiBaseUrl(raw);
    if (!url || preferred.includes(url)) {
      return;
    }
    preferred.push(url);
  };

  const addEnvIfRemote = () => {
    for (const raw of [ENV_DEV_API_BASE_URL, ENV_API_BASE_URL]) {
      const url = sanitizeApiBaseUrl(raw);
      if (!url) {
        continue;
      }
      const host = hostOf(url);
      // Loopback in .env is not reachable from a phone unless adb reverse is up.
      // It is added later as a fallback, never as the only target.
      if (host && !isLoopbackHost(host) && !isEmulatorOnlyHost(host)) {
        add(url);
      }
    }
  };

  if (Platform.OS === 'android') {
    const emulator = isAndroidEmulator() || isEmulatorOnlyHost(metroHost);
    if (emulator) {
      add(localBase(metroHost === '10.0.3.2' ? '10.0.3.2' : '10.0.2.2'));
      add(localBase('127.0.0.1'));
    } else {
      addEnvIfRemote();
      if (metroHost && !isLoopbackHost(metroHost) && !isEmulatorOnlyHost(metroHost)) {
        add(localBase(metroHost));
      }
      DEV_LAN_HOSTS.forEach(host => add(localBase(host)));
      add(localBase('127.0.0.1'));
    }
  } else {
    add(localBase('localhost'));
    add(localBase('127.0.0.1'));
    addEnvIfRemote();
    if (metroHost && !isLoopbackHost(metroHost)) {
      add(localBase(metroHost));
    }
    DEV_LAN_HOSTS.forEach(host => add(localBase(host)));
  }

  return preferred.length > 0 ? preferred : [HOSTED_DEV_API_BASE_URL];
}

function getApiBaseUrls(): string[] {
  // APP_MODE=production wins even in a debug build (useful for testing against
  // https://api.selorg.com from Metro). Release builds always stay on production,
  // matching the Picker and HSD apps, so a local APP_MODE=development cannot ship
  // a Play build that calls 127.0.0.1.
  const isProduction = !__DEV__ || ENV_APP_MODE === 'production';

  if (isProduction) {
    return [
      sanitizeApiBaseUrl(ENV_PROD_API_BASE_URL) ||
        sanitizeApiBaseUrl(ENV_API_BASE_URL) ||
        PROD_FALLBACK_API_BASE_URL,
    ];
  }
  return getDevApiCandidates();
}

const apiBaseUrls = assertBrandApiIsolation(getApiBaseUrls());

let activeApiBaseUrl: string | null = null;

/** Base URL of the host that last answered, or the first candidate. */
export function getApiBaseUrl(): string {
  return activeApiBaseUrl || apiBaseUrls[0] || '';
}

export function pinApiBaseUrl(url: string): void {
  const next = sanitizeApiBaseUrl(url);
  if (next) {
    activeApiBaseUrl = next;
  }
}

/** Native Google Maps on Android stays blank without a real key. */
export function hasGoogleMapsKey(): boolean {
  const value = String(ENV_GOOGLE_MAPS_API_KEY_DOT || '').trim();
  if (!value || value === 'your-google-maps-api-key') {
    return false;
  }
  return value.length >= 20;
}

export const environment = {
  get apiBaseUrl() {
    return getApiBaseUrl();
  },
  apiBaseUrls,
  useMockData: false,
  otpLength: 4,
  requestTimeoutMs: 8000,
  codDepositLimit: 2000,
  supportPhone: brand.support.phone,
  supportEmail: brand.support.email,
  appVersion: 'v1.4',
};

if (__DEV__) {
  console.log(`[${brand.logTag}] API base URL:`, environment.apiBaseUrl);
  console.log(`[${brand.logTag}] API candidates:`, environment.apiBaseUrls);
  console.log(`[${brand.logTag}] APP_MODE:`, ENV_APP_MODE || '(unset)');
}
