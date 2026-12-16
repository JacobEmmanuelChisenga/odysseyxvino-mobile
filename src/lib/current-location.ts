import * as Location from 'expo-location';
import { Platform } from 'react-native';

import {
  formatLocalityLabel,
  reverseGeocode,
  type GeocodeResult,
} from '@/lib/geocode';

export type CurrentLocationCapture =
  | { ok: true; result: GeocodeResult }
  | { ok: false; reason: 'web' | 'permission_denied' | 'position_unavailable' | 'geocode_failed' };


async function reverseFromExpo(latitude: number, longitude: number): Promise<GeocodeResult | null> {
  try {
    const places = await Location.reverseGeocodeAsync({ latitude, longitude });
    const place = places[0];
    if (!place) return null;

    const city =
      place.city ?? place.district ?? place.subregion ?? place.name ?? undefined;
    const province = place.region ?? undefined;
    const area =
      (place.district && place.district !== city ? place.district : undefined) ??
      place.name ??
      undefined;

    const streetLine = [place.streetNumber, place.street].filter(Boolean).join(' ').trim();
    const address_line = streetLine || place.name || undefined;

    return {
      latitude,
      longitude,
      city,
      province,
      area,
      address_line,
      formatted_address: formatLocalityLabel({
        area,
        city,
        province,
        formatted_address: [address_line, city, province, place.country].filter(Boolean).join(', '),
      }),
    };
  } catch {
    return null;
  }
}

export async function captureCurrentLocationAddress(): Promise<CurrentLocationCapture> {
  if (Platform.OS === 'web') {
    return { ok: false, reason: 'web' };
  }

  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) {
    return { ok: false, reason: 'permission_denied' };
  }

  let position: Location.LocationObject;
  try {
    position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });
  } catch {
    return { ok: false, reason: 'position_unavailable' };
  }

  const { latitude, longitude } = position.coords;

  const expoPlace = await reverseFromExpo(latitude, longitude);
  const nominatimPlace = expoPlace?.city ? null : await reverseGeocode(latitude, longitude);

  const merged: GeocodeResult = {
    latitude,
    longitude,
    city: expoPlace?.city ?? nominatimPlace?.city,
    province: expoPlace?.province ?? nominatimPlace?.province,
    area: expoPlace?.area ?? nominatimPlace?.area,
    address_line:
      expoPlace?.address_line ??
      nominatimPlace?.address_line ??
      nominatimPlace?.formatted_address?.split(',')[0],
    formatted_address:
      nominatimPlace?.formatted_address ??
      (expoPlace
        ? [expoPlace.address_line, expoPlace.city, expoPlace.province].filter(Boolean).join(', ')
        : undefined),
  };

  if (merged.city || merged.formatted_address) {
    return { ok: true, result: merged };
  }

  return {
    ok: true,
    result: {
      latitude,
      longitude,
      address_line: `Near ${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
      formatted_address: `Near ${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
    },
  };
}

/** Short chip label for headers (e.g. "Riverside, Ndola"). */
export async function getDeliveryLocalityLabel(): Promise<string | null> {
  const captured = await captureCurrentLocationAddress();
  if (!captured.ok) return null;
  return formatLocalityLabel(captured.result);
}