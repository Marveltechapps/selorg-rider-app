import {NativeModules, Platform} from 'react-native';
import {
  API_BASE_URL as ENV_API_BASE_URL_DOT,
  APP_MODE as ENV_APP_MODE_DOT,
  DEV_API_BASE_URL as ENV_DEV_API_BASE_URL_DOT,
  PROD_API_BASE_URL as ENV_PROD_API_BASE_URL_DOT,
} from '@env';

/**
 * API host resolution matches the working Customer app:
 * 1. DEV_API_BASE_URL / API_BASE_URL from .env (via react-native-dotenv)
 * 2. Metro packager LAN IP → local selorg-service
 * 3. Android emulator / iOS simulator loopback
 *
 * Picker/Rider routes are mounted at `/api/v1/picker/*`, so the base is `/api/v1`
 * (Customer uses `/api/v1/customer`).
 *
 * Do NOT prefer hosted dev-api by default — local OTP provider config lives in
 * selorg-service/.env and only applies to the backend you actually call.
 */
const DEV_API_PORT = 3333;
const DEV_API_PATH = '/api/v1';
const HOSTED_DEV_API_BASE_URL = 'https://dev-api.selorg.com/api/v1';
const PROD_FALLBACK_API_BASE_URL = 'https://api.selorg.com/api/v1';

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

/** Android emulator host-loopback — useless on a physical phone. */
function isEmulatorOnlyUrl(url: string): boolean {
  return /:\/\/(10\.0\.2\.2|10\.0\.3\.2)(:|\/|$)/i.test(url);
}

function getDevApiCandidates(): string[] {
  const metroHost = getMetroHost();
  const preferred: string[] = [];

  const add = (raw?: string | null) => {
    const url = sanitizeApiBaseUrl(raw);
    if (!url || preferred.includes(url)) {
      return;
    }
    // Never put emulator-only hosts first when Metro is a real LAN IP.
    if (
      metroHost &&
      !isLoopbackHost(metroHost) &&
      isEmulatorOnlyUrl(url)
    ) {
      return;
    }
    preferred.push(url);
  };

  // adb reverse: Metro on localhost → API on 127.0.0.1 MUST win over LAN .env.
  if (metroHost && isLoopbackHost(metroHost)) {
    add(`http://127.0.0.1:${DEV_API_PORT}${DEV_API_PATH}`);
    add(`http://localhost:${DEV_API_PORT}${DEV_API_PATH}`);
  }

  // Explicit .env (127.0.0.1 for wireless ADB, or LAN IP when on same Wi‑Fi).
  add(ENV_DEV_API_BASE_URL);
  add(ENV_API_BASE_URL);

  // Metro packager host → same machine as selorg-service.
  if (metroHost && !isLoopbackHost(metroHost)) {
    add(`http://${metroHost}:${DEV_API_PORT}${DEV_API_PATH}`);
  }

  // Emulator-only — do not prefer when Metro is already loopback via reverse.
  if (Platform.OS === 'android' && !metroHost) {
    add(`http://10.0.2.2:${DEV_API_PORT}${DEV_API_PATH}`);
  }

  // Do NOT append hosted dev-api as a silent fallback — it makes OTP slow and
  // hits a different backend than local selorg-service.

  return preferred.length > 0
    ? preferred
    : [HOSTED_DEV_API_BASE_URL];
}

function getApiBaseUrls(): string[] {
  if (ENV_APP_MODE === 'production') {
    return [
      sanitizeApiBaseUrl(ENV_PROD_API_BASE_URL) ||
        sanitizeApiBaseUrl(ENV_API_BASE_URL) ||
        PROD_FALLBACK_API_BASE_URL,
    ];
  }
  return getDevApiCandidates();
}

const apiBaseUrls = getApiBaseUrls();

export const environment = {
  apiBaseUrl: apiBaseUrls[0],
  apiBaseUrls,
  useMockData: false,
  otpLength: 4,
  requestTimeoutMs: 8000,
  codDepositLimit: 2000,
  supportPhone: '+91 9444183378',
  supportEmail: 'selorginfo@gmail.com',
  appVersion: 'v1.0.0',
};

if (__DEV__) {
  console.log('[SelorgRider] API base URL:', environment.apiBaseUrl);
  console.log('[SelorgRider] API candidates:', environment.apiBaseUrls);
  console.log('[SelorgRider] APP_MODE:', ENV_APP_MODE || '(unset)');
}
