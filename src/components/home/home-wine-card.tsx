import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/components/ui/app-icon';
import { Money } from '@/components/ui/forms';
import { RemoteImage } from '@/components/ui/remote-image';
import { StarRating } from '@/components/ui/rating';
import { Brand, CardShadow } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { getWineImageUrl } from '@/lib/wine-image';
import type { Wine } from '@/services/api/types';

export function HomeWineCard({
  wine,
  onPress,
  onAdd,
}: {
  wine: Wine;
  onPress: () => void;
  onAdd?: () => void;
}) {
  const inStock = wine.in_stock !== false;
  const price = wine.price_from ?? wine.variants?.[0]?.selling_price;

  return (
    <View style={styles.card}>
      <View style={styles.imageWrap}>
        <Pressable onPress={onPress} style={styles.imageHit}>
          <RemoteImage uri={getWineImageUrl(wine)} style={styles.image} contentFit="contain" />
        </Pressable>
        {onAdd && inStock ? (
          <Pressable onPress={onAdd} style={styles.addBtn} hitSlop={8}>
            <AppIcon name="plus" size={18} color={Brand.white} />
          </Pressable>
        ) : null}
      </View>
      <Pressable onPress={onPress} style={styles.body}>
        <Text style={styles.name} numberOfLines={2}>{wine.name}</Text>
        {wine.category?.name ? (
          <Text style={styles.meta} numberOfLines={1}>{wine.category.name}</Text>
        ) : null}
        <View style={styles.footer}>
          {price != null ? <Money amount={price} currency={wine.currency} /> : null}
          <StarRating rating={wine.average_rating} size={11} />
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 172,
    backgroundColor: Brand.white,
    borderRadius: 20,
    marginRight: Spacing.two,
    overflow: 'hidden',
    ...CardShadow,
  },
  imageWrap: {
    height: 148,
    backgroundColor: Brand.creamDark,
    padding: Spacing.two,
    position: 'relative',
  },
  imageHit: {
    flex: 1,
  },
  image: {
    flex: 1,
    borderRadius: 12,
  },
  addBtn: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    zIndex: 2,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    paddingHorizontal: Spacing.two,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.three,
    gap: 4,
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
    color: Brand.ink,
    lineHeight: 20,
  },
  meta: {
    fontSize: 12,
    color: Brand.muted,
  },
  footer: {
    marginTop: 6,
    gap: 4,
  },
});
