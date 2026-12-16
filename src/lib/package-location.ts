import type { Package, ExperienceBooking, PackageVenue } from '@/services/api/types';

export type LocationMode = 'at_customer' | 'at_venue';

export function getPackageLocationMode(pkg: Package): LocationMode {
  return pkg.location_mode === 'at_venue' ? 'at_venue' : 'at_customer';
}

export function packageRequiresCustomerAddress(pkg: Package): boolean {
  return getPackageLocationMode(pkg) === 'at_customer' && Boolean(pkg.requirements?.location);
}

export function getBookingLocationLabel(booking: ExperienceBooking): string | null {
  if (booking.fulfilment_location_mode === 'at_venue') {
    return booking.venue_display ?? 'Odyssey X Vino venue';
  }
  if (booking.location_notes) {
    return booking.location_notes;
  }
  return null;
}

export function formatVenueAddress(venue: PackageVenue): string {
  return venue.formatted_address || [venue.name, venue.address_line, venue.city].filter(Boolean).join(', ');
}