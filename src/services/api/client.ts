/**
 * Thin API client stub. Today every method resolves from local mock data after
 * a small simulated latency. To integrate a real backend, set `API_BASE_URL`
 * and replace `mockDelay` bodies with `fetch(`${API_BASE_URL}${path}`, …)` — no
 * screen or store code needs to change because everything consumes the typed
 * service interfaces in this folder.
 */
export const API_BASE_URL = ''; // e.g. 'https://api.selorg.in'

export function mockDelay<T>(value: T, ms = 350): Promise<T> {
  return new Promise(resolve => setTimeout(() => resolve(value), ms));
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
  if (!API_BASE_URL) {
    throw new Error(
      `API_BASE_URL not configured — ${path} should be served from a mock service`,
    );
  }
  const res = await fetch(`${API_BASE_URL}${path}`, {
    headers: {'Content-Type': 'application/json'},
    ...init,
  });
  const data = (await res.json()) as T;
  return {ok: res.ok, data, error: res.ok ? undefined : String(res.status)};
}
