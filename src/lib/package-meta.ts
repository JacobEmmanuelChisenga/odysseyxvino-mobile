import type { Package } from '@/services/api/types';

export const PACKAGE_TYPE_LABELS: Record<string, string> = {
  chef_experience: 'Chef experience',
  wine_package: 'Wine package',
  food_wine_package: 'Food & wine',
  wine_experience: 'Wine experience',
  event_package: 'Event',
  social_experience: 'Social',
  luxury_experience: 'Luxury',
};

export function getPackageMeta(pkg: Package): string | null {
  const typeLabel = PACKAGE_TYPE_LABELS[pkg.package_type];
  const parts = [pkg.category?.name ?? typeLabel].filter(Boolean);
  if (pkg.duration_minutes) {
    const hours = Math.round(pkg.duration_minutes / 60);
    parts.push(`${hours}h`);
  }
  return parts.length > 0 ? parts.join(' · ') : null;
}

export function getPackageGuestLabel(pkg: Package): string | null {
  if (!pkg.min_guests && !pkg.max_guests) return null;
  if (pkg.min_guests && pkg.max_guests) return `${pkg.min_guests}–${pkg.max_guests} guests`;
  if (pkg.min_guests) return `${pkg.min_guests}+ guests`;
  if (pkg.max_guests) return `Up to ${pkg.max_guests} guests`;
  return null;
}
