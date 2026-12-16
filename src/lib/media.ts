import { getApiBaseUrl } from '@/services/api/client';

function apiOrigin(): string {
  return getApiBaseUrl().replace(/\/api\/v\d+$/i, '');
}

/** Normalize Filament-style stored values (string path, full URL, or JSON array string). */
export function normalizeMediaPath(value: unknown): string | null {
  if (value == null) return null;
  if (Array.isArray(value)) {
    const first = value[0];
    return typeof first === 'string' && first.trim() !== '' ? first.trim() : null;
  }
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      if (Array.isArray(parsed) && typeof parsed[0] === 'string') {
        return parsed[0].trim() || null;
      }
    } catch {
      return null;
    }
  }
  return trimmed;
}

/**
 * Build a URL the device can load: external https, or API-origin /storage/ path.
 * Rewrites localhost URLs from the API to the mobile API host (LAN IP).
 */
export function resolveMediaUrl(pathOrUrl: unknown): string | null {
  const raw = normalizeMediaPath(pathOrUrl);
  if (!raw) return null;

  if (/^https?:\/\//i.test(raw)) {
    try {
      const parsed = new URL(raw);
      if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
        return `${apiOrigin()}${parsed.pathname}${parsed.search}`;
      }
    } catch {
      return raw;
    }
    return raw;
  }

  let relative = raw.replace(/^\/+/, '');
  if (relative.startsWith('storage/')) {
    relative = relative.slice('storage/'.length);
  }

  return `${apiOrigin()}/storage/${relative}`;
}

/** @deprecated use resolveMediaUrl */
export function storageUrl(path: string | null | undefined): string | null {
  return resolveMediaUrl(path);
}

export function parseFoodPairings(raw: string | null | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(/[,;·]/)
    .map((s) => s.trim())
    .filter(Boolean);
}