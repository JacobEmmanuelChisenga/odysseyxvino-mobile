import { Pressable, StyleSheet, Text, View } from 'react-native';

import { RemoteImage } from '@/components/ui/remote-image';
import { Brand, CardShadow } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { getPackageGuestLabel, getPackageMeta } from '@/lib/package-meta';
import { getPackageImageUrl } from '@/lib/wine-image';
import type { Package } from '@/services/api/types';

export function ExperiencePackageCard({
  package: pkg,
  onPress,
}: {
  package: Package;
  onPress: () => void;
}) {
  const meta = getPackageMeta(pkg);
  const guests = getPackageGuestLabel(pkg);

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
        {meta ? <Text style={styles.meta} numberOfLines={1}>{meta}</Text> : null}
        <Text style={styles.desc} numberOfLines={2}>
          {pkg.short_description ?? pkg.description}
        </Text>
        <View style={styles.footer}>
          <Text style={styles.price}>{pkg.display_price}</Text>
          {guests ? <Text style={styles.guests}>{guests}</Text> : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Brand.white,
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: Spacing.three,
    ...CardShadow,
  },
  image: {
    height: 180,
    width: '100%',
  },
  body: {
    padding: Spacing.three,
    gap: 6,
  },
  name: {
    fontSize: 20,
    fontWeight: '700',
    color: Brand.ink,
    lineHeight: 26,
  },
  meta: {
    fontSize: 12,
    fontWeight: '600',
    color: Brand.muted,
  },
  desc: {
    fontSize: 14,
    color: Brand.muted,
    lineHeight: 20,
  },
  footer: {
    marginTop: 4,
    gap: 2,
  },
  price: {
    fontSize: 17,
    fontWeight: '700',
    color: Brand.primary,
  },
  guests: {
    fontSize: 12,
    color: Brand.muted,
    fontWeight: '600',
  },
});
