import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/components/ui/app-icon';
import { RemoteImage } from '@/components/ui/remote-image';
import { Brand } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { storageUrl } from '@/lib/media';

type ChefLike = {
  id: number;
  name: string;
  rating?: number | string | null;
  photo?: string | null;
  bio?: string | null;
};

export function ChefCardRow({
  chef,
  subtitle,
  onPress,
}: {
  chef: ChefLike;
  subtitle?: string;
  onPress?: () => void;
}) {
  const rating =
    chef.rating != null && Number.isFinite(Number(chef.rating))
      ? Number(chef.rating).toFixed(1)
      : null;

  const body = (
    <View style={styles.row}>
      <View style={styles.avatar}>
        {chef.photo ? (
          <RemoteImage
            uri={storageUrl(chef.photo)}
            style={styles.photo}
            contentFit="cover"
            placeholderIcon="person"
          />
        ) : (
          <AppIcon name="person" size={22} color={Brand.primary} />
        )}
      </View>
      <View style={styles.info}>
        <Text style={styles.name}>{chef.name}</Text>
        {rating ? <Text style={styles.rating}>{rating} rating</Text> : null}
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        {chef.bio && !subtitle ? (
          <Text style={styles.subtitle} numberOfLines={2}>{chef.bio}</Text>
        ) : null}
      </View>
      {onPress ? <AppIcon name="chevron-right" size={18} color={Brand.muted} /> : null}
    </View>
  );

  if (onPress) {
    return (
      <Pressable onPress={onPress} style={styles.pressable}>
        {body}
      </Pressable>
    );
  }

  return body;
}

const styles = StyleSheet.create({
  pressable: {
    borderRadius: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Brand.cream,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  photo: {
    width: 48,
    height: 48,
  },
  info: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: Brand.ink,
  },
  rating: {
    fontSize: 13,
    color: Brand.muted,
    fontWeight: '600',
  },
  subtitle: {
    fontSize: 13,
    color: Brand.muted,
    lineHeight: 18,
  },
});
