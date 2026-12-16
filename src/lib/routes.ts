import { type Href } from 'expo-router';

import { href } from '@/lib/href';

/** Canonical paths for stack / tab navigation (Expo Router 58). */
export const AppRoutes = {
  cart: '/cart',
  checkout: '/checkout',
  shop: '/(tabs)/shop',
  home: '/(tabs)',
  experiences: '/experiences',
  myExperiences: '/my-experiences',
} as const;

export function wineRoute(id: number | string): Href {
  return href(`/(tabs)/wine/${id}`);
}

export function toCart(): Href {
  return href(AppRoutes.cart);
}

export function toCheckout(): Href {
  return href(AppRoutes.checkout);
}

export function orderRoute(id: number | string): Href {
  return {
    pathname: '/order/[id]',
    params: { id: String(id) },
  } as Href;
}

export function toExperiences(): Href {
  return href(AppRoutes.experiences);
}

export function toMyExperiences(): Href {
  return href(AppRoutes.myExperiences);
}

export function experiencePackageRoute(id: number | string): Href {
  return {
    pathname: '/experience/[id]',
    params: { id: String(id) },
  } as Href;
}

export function experienceBookingRoute(id: number | string): Href {
  return {
    pathname: '/experience-booking/[id]',
    params: { id: String(id) },
  } as Href;
}