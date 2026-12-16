export type GeocodeResult = {
  latitude: number;
  longitude: number;
  formatted_address?: string;
  province?: string;
  city?: string;
  area?: string;
  address_line?: string;
};

const ZAMBIA_CENTER = { latitude: -14.25, longitude: 28.5 };

export function defaultMapCenter() {
  return { ...ZAMBIA_CENTER };
}

function pickFromAddress(address: Record<string, string>): {
  province?: string;
  city?: string;
  area?: string;
} {
  const area =
    address.suburb ??
    address.neighbourhood ??
    address.quarter ??
    address.hamlet ??
    address.residential;

  const city =
    address.city ??
    address.town ??
    address.municipality ??
    address.city_district ??
    address.county ??
    address.village;

  const province = address.state ?? address.region ?? address['ISO3166-2-lvl4'];

  return { province, city, area };
}

function inferFromDisplayName(displayName: string): { city?: string; province?: string } {
  const parts = displayName.split(',').map((p) => p.trim()).filter(Boolean);
  let city: string | undefined;
  let province: string | undefined;

  for (const part of parts) {
    const lower = part.toLowerCase();
    if (lower === 'zambia') continue;
    if (lower.includes('province')) {
      province = part.replace(/\s*province\s*$/i, '').trim() || part;
      continue;
    }
    if (!city && part.length > 1 && !/^\d/.test(part)) {
      city = part;
    }
  }

  if (!city && parts.length >= 2) {
    const beforeCountry = parts.filter((p) => p.toLowerCase() !== 'zambia');
    const candidate = beforeCountry[beforeCountry.length - 1];
    if (candidate && !/province$/i.test(candidate)) {
      city = candidate;
    }
  }

  return { city, province };
}

export function mapNominatimReverse(
  latitude: number,
  longitude: number,
  item: { display_name?: string; address?: Record<string, string> },
): GeocodeResult | null {
  if (!item.display_name) return null;

  const address = item.address ?? {};
  let { province, city, area } = pickFromAddress(address);

  if (!city || !province) {
    const inferred = inferFromDisplayName(item.display_name);
    city = city ?? inferred.city;
    province = province ?? inferred.province;
  }

  return {
    latitude,
    longitude,
    formatted_address: item.display_name,
    province: province ?? undefined,
    city: city ?? undefined,
    area,
    address_line: item.display_name.split(',')[0]?.trim(),
  };
}

export async function reverseGeocode(latitude: number, longitude: number): Promise<GeocodeResult | null> {
  const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=16&addressdetails=1`;
  const response = await fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': 'OdysseyXVinoMobile/1.0' },
  });

  if (!response.ok) return null;

  const item = (await response.json()) as {
    display_name?: string;
    address?: Record<string, string>;
  };

  return mapNominatimReverse(latitude, longitude, item);
}

export async function searchPlaces(query: string): Promise<GeocodeResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 3) return [];

  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=8&countrycodes=zm&q=${encodeURIComponent(trimmed)}`;
  const response = await fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': 'OdysseyXVinoMobile/1.0' },
  });

  if (!response.ok) return [];

  const results = (await response.json()) as Array<{
    lat: string;
    lon: string;
    display_name: string;
    address?: Record<string, string>;
  }>;

  return results
    .map((item) =>
      mapNominatimReverse(Number(item.lat), Number(item.lon), {
        display_name: item.display_name,
        address: item.address,
      }),
    )
    .filter((r): r is GeocodeResult => r !== null);
}

export function formatLocalityLabel(result: Pick<GeocodeResult, 'area' | 'city' | 'province' | 'formatted_address'>): string {
  const parts = [result.area, result.city].filter(Boolean);
  if (parts.length > 0) return parts.join(', ');
  if (result.city) return result.city;
  if (result.province) return result.province;
  if (result.formatted_address) {
    const short = result.formatted_address.split(',').slice(0, 2).join(', ').trim();
    if (short) return short;
  }
  return 'Your location';
}