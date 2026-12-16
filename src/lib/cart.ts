import { router } from 'expo-router';

import { toCart } from '@/lib/routes';
import { notify } from '@/lib/notify';
import { cartApi, catalogApi, unwrapResource } from '@/services/api';
import { getAuthToken } from '@/services/api/client';
import { ApiError, type Wine } from '@/services/api/types';

export async function addWineToCart(wine: Wine, quantity = 1): Promise<string> {
  if (!getAuthToken()) {
    throw new Error('Please sign in to add items to your cart.');
  }

  let variants = wine.variants;
  if (!variants?.length) {
    const detail = unwrapResource(await catalogApi.showWine(wine.id));
    variants = detail.variants;
  }

  const variant = variants?.find((v) => v.in_stock);
  if (!variant) {
    throw new Error(
      wine.in_stock === false || variants?.length
        ? 'This wine is out of stock.'
        : 'This wine is currently unavailable.',
    );
  }

  await cartApi.addItem(variant.id, quantity);
  return quantity > 1 ? `${wine.name} × ${quantity} added to cart` : `${wine.name} added to cart`;
}

export function cartAddError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return 'Please sign in to add items to your cart.';
    return error.firstError();
  }
  if (error instanceof Error) return error.message;
  return 'Could not add to cart';
}

export function confirmAddedToCart(message: string) {
  notify('Added to cart', message, () => router.push(toCart()));
}
