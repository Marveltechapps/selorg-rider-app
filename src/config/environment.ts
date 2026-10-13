import {NativeModules, Platform} from 'react-native';
import {
  API_BASE_URL as ENV_API_BASE_URL_DOT,
  APP_MODE as ENV_APP_MODE_DOT,
  DEV_API_BASE_URL as ENV_DEV_API_BASE_URL_DOT,
  PROD_API_BASE_URL as ENV_PROD_API_BASE_URL_DOT,
} from '@env';
import {DEV_LAN_HOSTS} from './devHosts.generated';
import {BRAND_KEY, brandConfig} from '../brands';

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
// Selorg's own hosts are only a fallback for Selorg; a partner must configure its API.
const IS_SELORG = BRAND_KEY === 'selorg';
const HOSTED_DEV_API_BASE_URL = IS_SELORG ? 'https://dev-api.selorg.com/api/v1' : '';
const PROD_FALLBACK_API_BASE_URL = IS_SELORG ? 'https://api.selorg.com/api/v1' : '';
const SELORG_HOST = /(^|\.)selorg\.(com|in)$/i;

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

  return preferred.length > 0 ? preferred : [HOSTED_DEV_API_BASE_URL].filter(Boolean);
}

/** A partner brand must have an API configured and must never reach a Selorg host. */
export function partnerApiProblems(brandKey: string, urls: string[]): string[] {
  if (brandKey === 'selorg') {
    return [];
  }
  const configured = urls.filter(Boolean);
  if (configured.length === 0) {
    return [`No API URL configured for brand "${brandKey}". Run: npm run brand:${brandKey}`];
  }
  return configured.some(u => SELORG_HOST.test(hostOf(u)))
    ? [`Brand "${brandKey}" must not use a Selorg API host.`]
    : [];
}

function getApiBaseUrls(): string[] {
  // APP_MODE=production wins even in a debug build (useful for testing against
  // https://api.selorg.com from Metro). A release build never falls back to the
  // local dev candidates unless APP_MODE explicitly says development.
  const isProduction =
    ENV_APP_MODE === 'production' ||
    (!__DEV__ && ENV_APP_MODE !== 'development');

  if (isProduction) {
    return [
      sanitizeApiBaseUrl(ENV_PROD_API_BASE_URL) ||
        sanitizeApiBaseUrl(ENV_API_BASE_URL) ||
        PROD_FALLBACK_API_BASE_URL,
    ];
  }
  return getDevApiCandidates();
}

const apiBaseUrls = getApiBaseUrls();
const apiProblems = partnerApiProblems(BRAND_KEY, apiBaseUrls);
if (apiProblems.length) {
  throw new Error(`[env] ${apiProblems.join('\n[env] ')}`);
}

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

export const environment = {
  get apiBaseUrl() {
    return getApiBaseUrl();
  },
  apiBaseUrls,
  useMockData: false,
  otpLength: 4,
  requestTimeoutMs: 8000,
  codDepositLimit: 2000,
  supportPhone: brandConfig.supportPhone,
  supportEmail: brandConfig.supportEmail,
  appVersion: 'v1.0.0',
};

if (__DEV__) {
  console.log('[SelorgRider] API base URL:', environment.apiBaseUrl);
  console.log('[SelorgRider] API candidates:', environment.apiBaseUrls);
  console.log('[SelorgRider] APP_MODE:', ENV_APP_MODE || '(unset)');
}
