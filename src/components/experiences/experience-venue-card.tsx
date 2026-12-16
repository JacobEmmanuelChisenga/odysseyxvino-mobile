import { StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/components/ui/app-icon';
import { Brand, CardShadow } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { formatVenueAddress } from '@/lib/package-location';
import type { PackageVenue } from '@/services/api/types';

export function ExperienceVenueCard({
  venue,
  compact = false,
}: {
  venue: PackageVenue;
  compact?: boolean;
}) {
  return (
    <View style={[styles.card, compact && styles.cardCompact]}>
      <View style={styles.iconWrap}>
        <AppIcon name="wine" size={compact ? 20 : 24} color={Brand.primary} />
      </View>
      <View style={styles.copy}>
        <Text style={[styles.kicker, compact && styles.kickerCompact]}>Join us at our venue</Text>
        <Text style={[styles.title, compact && styles.titleCompact]}>{venue.name}</Text>
        <Text style={styles.address}>{formatVenueAddress(venue)}</Text>
        {venue.directions ? <Text style={styles.directions}>{venue.directions}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
    backgroundColor: Brand.white,
    borderRadius: 16,
    padding: Spacing.three,
    borderWidth: 1,
    borderColor: Brand.border,
    ...CardShadow,
  },
  cardCompact: {
    backgroundColor: Brand.cream,
    shadowOpacity: 0,
    elevation: 0,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(155, 1, 29, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    flex: 1,
    gap: 4,
  },
  kicker: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  kickerCompact: {
    fontSize: 10,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    color: Brand.ink,
    letterSpacing: -0.2,
  },
  titleCompact: {
    fontSize: 15,
  },
  address: {
    fontSize: 14,
    lineHeight: 20,
    color: Brand.ink,
    fontWeight: '600',
  },
  directions: {
    fontSize: 13,
    lineHeight: 18,
    color: Brand.muted,
    marginTop: 4,
  },
});