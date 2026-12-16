import { Pressable, StyleSheet, Text, View } from 'react-native';

import { RemoteImage } from '@/components/ui/remote-image';
import { Brand, CardShadow } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { getPackageImageUrl } from '@/lib/wine-image';
import type { Package } from '@/services/api/types';

export function HomeExperienceCard({
  package: pkg,
  onPress,
}: {
  package: Package;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.card}>
      <RemoteImage
        uri={getPackageImageUrl(pkg.cover_image)}
        style={styles.image}
        contentFit="cover"
        placeholderIcon="sparkles"
      />
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={2}>{pkg.name}</Text>
        <Text style={styles.price}>{pkg.display_price}</Text>
        {pkg.min_guests && pkg.max_guests ? (
          <Text style={styles.guests}>{pkg.min_guests}–{pkg.max_guests} guests</Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 260,
    backgroundColor: Brand.white,
    borderRadius: 20,
    marginRight: Spacing.two,
    overflow: 'hidden',
    ...CardShadow,
  },
  image: {
    height: 130,
    width: '100%',
  },
  body: {
    padding: Spacing.three,
    gap: 4,
  },
  name: {
    fontSize: 17,
    fontWeight: '700',
    color: Brand.ink,
    lineHeight: 22,
  },
  price: {
    fontSize: 15,
    fontWeight: '700',
    color: Brand.primary,
  },
  guests: {
    fontSize: 12,
    color: Brand.muted,
  },
});
