import {environment} from '../../config/environment';

export const API_BASE_URL = environment.apiBaseUrl;

// In-memory token store — survives navigation, cleared on logout.
// For persistence across app restarts, swap with @react-native-async-storage/async-storage.
let _token: string | null = null;

export function saveToken(token: string): void {
  _token = token;
}

export function getToken(): string | null {
  return _token;
}

export function clearToken(): void {
  _token = null;
}

function authHeaders(): Record<string, string> {
  return _token ? {Authorization: `Bearer ${_token}`} : {};
}

// Service response envelope: { success, message, data, error, pagination, timestamp }
interface ServiceEnvelope<T> {
  success: boolean;
  message: string;
  data: T | null;
  error: {message?: string; code?: number} | null;
}

export interface ApiResult<T> {
  ok: boolean;
  data: T;
  error?: string;
}

export async function request<T>(
  path: string,
  init?: RequestInit,
): Promise<ApiResult<T>> {
  const {headers: extraHeaders, ...restInit} = init ?? {};
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...restInit,
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(),
      ...(extraHeaders as Record<string, string> | undefined),
    },
  });

  const envelope = (await res.json()) as ServiceEnvelope<T>;

  if (envelope.success && envelope.data !== null && envelope.data !== undefined) {
    return {ok: true, data: envelope.data};
  }
  if (envelope.success) {
    // success but data is null (e.g. action endpoints that return {ok:true})
    return {ok: true, data: envelope.data as unknown as T};
  }
  const errMsg =
    envelope.error?.message || envelope.message || String(res.status);
  return {ok: false, data: null as unknown as T, error: errMsg};
}

/** @deprecated Only used by tests and local stubs — remove when all APIs are live. */
export function mockDelay<T>(value: T, ms = 350): Promise<T> {
  return new Promise(resolve => setTimeout(() => resolve(value), ms));
}
