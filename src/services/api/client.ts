import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { ApiError, type ApiErrorBody } from '@/services/api/types';

const TOKEN_KEY = 'wine_delivery_token';

let memoryToken: string | null = null;
let tokenListener: ((token: string | null) => void) | null = null;

export function getApiBaseUrl(): string {
  const url = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '');
  if (!url) {
    throw new Error('EXPO_PUBLIC_API_URL is not set. Copy .env.example to .env.');
  }
  return url;
}

export function onAuthTokenChange(listener: (token: string | null) => void) {
  tokenListener = listener;
}

export async function loadStoredToken(): Promise<string | null> {
  if (Platform.OS === 'web') {
    memoryToken = globalThis.localStorage?.getItem(TOKEN_KEY) ?? null;
    return memoryToken;
  }

  memoryToken = await SecureStore.getItemAsync(TOKEN_KEY);
  return memoryToken;
}

export async function setAuthToken(token: string | null): Promise<void> {
  memoryToken = token;
  tokenListener?.(token);

  if (Platform.OS === 'web') {
    if (token) globalThis.localStorage?.setItem(TOKEN_KEY, token);
    else globalThis.localStorage?.removeItem(TOKEN_KEY);
    return;
  }

  if (token) await SecureStore.setItemAsync(TOKEN_KEY, token);
  else await SecureStore.deleteItemAsync(TOKEN_KEY);
}

export function getAuthToken(): string | null {
  if (memoryToken) return memoryToken;
  if (Platform.OS === 'web') {
    memoryToken = globalThis.localStorage?.getItem(TOKEN_KEY) ?? null;
  }
  return memoryToken;
}

type RequestOptions = {
  method?: string;
  body?: unknown;
  token?: string | null;
  auth?: boolean;
  /** Default 25s — fail fast when API host is wrong or server is down. */
  timeoutMs?: number;
};

const DEFAULT_TIMEOUT_MS = 25_000;

function isCanceledFetchError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  const message = error.message.toLowerCase();

  return (
    error.name === 'AbortError' ||
    message.includes('aborted') ||
    message.includes('canceled') ||
    message.includes('cancelled')
  );
}

export function isBenignApiCancellation(error: unknown): boolean {
  return error instanceof ApiError && error.canceled;
}

function mapFetchFailure(e: unknown, timeoutMs: number): ApiError {
  if (e instanceof ApiError) {
    return e;
  }
  if (isCanceledFetchError(e)) {
    return new ApiError(
      0,
      {
        message:
          e instanceof Error && e.name === 'AbortError'
            ? `Request timed out after ${Math.round(timeoutMs / 1000)}s.`
            : 'Request was canceled.',
      },
      true,
    );
  }
  if (e instanceof Error && e.message.includes('FormDataPart')) {
    return new ApiError(0, {
      message: 'Could not prepare the photo for upload. Try again or post without a photo.',
    });
  }
  const hint =
    e instanceof Error && e.message && !e.message.includes('Network request failed')
      ? ` ${e.message}`
      : '';

  return new ApiError(0, {
    message: `Cannot reach the API at ${getApiBaseUrl()}.${hint} On this PC run: php artisan serve --host=0.0.0.0 --port=8000`,
  });
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (e) {
    if (e instanceof Error && e.name === 'AbortError') {
      throw new ApiError(
        0,
        {
          message: `Request timed out after ${Math.round(timeoutMs / 1000)}s. Check EXPO_PUBLIC_API_URL and that the API is running.`,
        },
        true,
      );
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };

  const useAuth = options.auth !== false;
  const token = options.token === undefined ? getAuthToken() : options.token;
  if (useAuth && token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const url = `${getApiBaseUrl()}${path.startsWith('/') ? path : `/${path}`}`;

  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  let response: Response;
  try {
    response = await fetchWithTimeout(
      url,
      {
        method: options.method ?? (options.body ? 'POST' : 'GET'),
        headers,
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      },
      timeoutMs,
    );
  } catch (e) {
    throw mapFetchFailure(e, timeoutMs);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  let data: ApiErrorBody & T;
  try {
    data = text ? (JSON.parse(text) as ApiErrorBody & T) : ({} as ApiErrorBody & T);
  } catch {
    throw new ApiError(response.status, {
      message: 'The server returned an unexpected response. Check that the API is running.',
    });
  }

  if (!response.ok) {
    throw new ApiError(response.status, data);
  }

  return data as T;
}

export async function apiFormRequest<T>(path: string, formData: FormData, method = 'POST'): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  const token = getAuthToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const url = `${getApiBaseUrl()}${path.startsWith('/') ? path : `/${path}`}`;

  let response: Response;
  try {
    response = await fetchWithTimeout(url, { method, headers, body: formData }, DEFAULT_TIMEOUT_MS);
  } catch (e) {
    throw mapFetchFailure(e, DEFAULT_TIMEOUT_MS);
  }

  const text = await response.text();
  let data: ApiErrorBody & T;
  try {
    data = text ? (JSON.parse(text) as ApiErrorBody & T) : ({} as ApiErrorBody & T);
  } catch {
    throw new ApiError(response.status, {
      message: 'The server returned an unexpected response. Check that the API is running.',
    });
  }

  if (!response.ok) {
    throw new ApiError(response.status, data);
  }

  return data as T;
}
