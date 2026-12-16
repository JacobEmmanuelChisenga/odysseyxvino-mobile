import type { Wine, WineCategory } from '@/services/api/types';
import { resolveMediaUrl } from '@/lib/media';

function isLikelyRasterUrl(url: string): boolean {
  return !/\.svg(\?|$)/i.test(url);
}

export function getWineImageUrl(wine: Wine | null | undefined): string | null {
  const path = wine?.primary_image?.image_path;
  const fromPath = resolveMediaUrl(path);
  if (fromPath) return fromPath;

  const apiUrl = wine?.primary_image?.url;
  if (apiUrl && isLikelyRasterUrl(apiUrl)) {
    return resolveMediaUrl(apiUrl);
  }

  if (wine?.images?.length) {
    const alt = wine.images.find((img) => img.image_path) ?? wine.images[0];
    return resolveMediaUrl(alt?.url ?? alt?.image_path);
  }

  return null;
}

export function getPackageImageUrl(coverImage: string | null | undefined): string | null {
  return resolveMediaUrl(coverImage);
}

export function getCategoryImageUrl(category: Pick<WineCategory, 'image' | 'image_url'> | null | undefined): string | null {
  return resolveMediaUrl(category?.image_url ?? category?.image);
}