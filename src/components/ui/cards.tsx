import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { RemoteImage } from '@/components/ui/remote-image';
import { Brand, CardShadow } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { getPackageImageUrl, getWineImageUrl } from '@/lib/wine-image';
import { Money } from '@/components/ui/forms';
import type { Package, Wine } from '@/services/api/types';

import { AppIcon } from './app-icon';
import { StarRating } from './rating';

export function WineCard({
  wine,
  onPress,
  onAdd,
}: {
  wine: Wine;
  onPress: () => void;
  onAdd?: () => void;
}) {
  const price = wine.price_from ?? wine.variants?.[0]?.selling_price;

  return (
    <Pressable onPress={onPress} style={styles.wineCard}>
      <RemoteImage
        uri={getWineImageUrl(wine)}
        style={styles.wineImage}
        contentFit="contain"
      />
      <Text style={styles.wineName} numberOfLines={2}>{wine.name}</Text>
      {price != null && <Money amount={price} currency={wine.currency} />}
      <StarRating rating={wine.average_rating} size={12} />
      {onAdd ? (
        <Pressable onPress={onAdd} style={styles.addBtn}>
          <AppIcon name="plus" size={16} color={Brand.white} />
        </Pressable>
      ) : null}
    </Pressable>
  );
}

export function ExperienceCard({
  package: pkg,
  onPress,
}: {
  package: Package;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.experienceCard}>
      <RemoteImage
        uri={getPackageImageUrl(pkg.cover_image)}
        style={styles.experienceHero}
        placeholderIcon="sparkles"
      />
      <View style={styles.experienceBody}>
        <Text style={styles.experienceName}>{pkg.name}</Text>
        <Text style={styles.experienceDesc} numberOfLines={2}>
          {pkg.short_description ?? pkg.description}
        </Text>
        <Text style={styles.experiencePrice}>{pkg.display_price}</Text>
        {pkg.min_guests && pkg.max_guests ? (
          <Text style={styles.guests}>{pkg.min_guests}–{pkg.max_guests} guests</Text>
        ) : null}
      </View>
    </Pressable>
  );
}

export function PostCard({
  author,
  body,
  wineName,
  winePrice,
  wineImageUrl,
  likes,
  comments,
  onPress,
  onViewWine,
}: {
  author: string;
  body: string;
  wineName?: string;
  winePrice?: number;
  wineImageUrl?: string | null;
  likes: number;
  comments: number;
  onPress?: () => void;
  onViewWine?: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.postCard}>
      <View style={styles.postAuthorRow}>
        <AppIcon name="person" size={16} color={Brand.muted} />
        <Text style={styles.postAuthor}>{author}</Text>
      </View>
      <RemoteImage uri={wineImageUrl} style={styles.postImage} contentFit="cover" />
      {wineName ? (
        <View style={styles.postWineRow}>
          <Text style={styles.postWineName}>{wineName}</Text>
          {winePrice != null && <Text style={styles.postWinePrice}>K{winePrice}</Text>}
        </View>
      ) : null}
      <Text style={styles.postBody}>{body}</Text>
      <View style={styles.postMeta}>
        <Text style={styles.postMetaText}>{likes} likes</Text>
        <Text style={styles.postMetaText}>{comments} comments</Text>
      </View>
      {onViewWine && wineName ? (
        <Pressable onPress={onViewWine} style={styles.viewWineBtn}>
          <Text style={styles.viewWineText}>View Wine</Text>
        </Pressable>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wineCard: {
    width: 150,
    backgroundColor: Brand.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Brand.border,
    padding: Spacing.two,
    marginRight: Spacing.two,
    ...CardShadow,
  },
  wineImage: {
    height: 100,
    borderRadius: 12,
    marginBottom: Spacing.two,
  },
  wineName: {
    fontSize: 14,
    fontWeight: '700',
    color: Brand.ink,
    marginBottom: 4,
  },
  addBtn: {
    position: 'absolute',
    top: Spacing.two,
    right: Spacing.two,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  experienceCard: {
    backgroundColor: Brand.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Brand.border,
    marginBottom: Spacing.three,
    overflow: 'hidden',
    ...CardShadow,
  },
  experienceHero: {
    height: 120,
    width: '100%',
  },
  experienceBody: { padding: Spacing.three, gap: 6 },
  experienceName: { fontSize: 20, fontWeight: '700', color: Brand.ink },
  experienceDesc: { fontSize: 14, color: Brand.muted, lineHeight: 20 },
  experiencePrice: { fontSize: 16, fontWeight: '700', color: Brand.primary },
  guests: { fontSize: 13, color: Brand.muted },
  postCard: {
    backgroundColor: Brand.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Brand.border,
    padding: Spacing.three,
    marginBottom: Spacing.three,
    gap: Spacing.two,
    ...CardShadow,
  },
  postAuthorRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  postAuthor: { fontWeight: '700', color: Brand.ink },
  postImage: {
    height: 160,
    borderRadius: 14,
  },
  postWineRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  postWineName: { fontWeight: '700', color: Brand.primary },
  postWinePrice: { fontWeight: '600', color: Brand.ink },
  postBody: { fontSize: 15, lineHeight: 22, color: Brand.charcoal },
  postMeta: { flexDirection: 'row', gap: Spacing.three },
  postMetaText: { color: Brand.muted, fontSize: 13 },
  viewWineBtn: {
    borderWidth: 1,
    borderColor: Brand.primary,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  viewWineText: { color: Brand.primary, fontWeight: '700' },
});
