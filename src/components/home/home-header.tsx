import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/ui/app-icon';
import { AppName, Brand } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { toCart } from '@/lib/routes';
import { href } from '@/lib/href';
import { wineLogo } from '@/lib/assets';

type Props = {
  greeting: string;
  deliveryLabel?: string;
  cartCount?: number;
  onSearchPress?: () => void;
  onDeliveryPress?: () => void;
};

export function HomeHeader({
  greeting,
  deliveryLabel = 'Detecting location…',
  cartCount = 0,
  onSearchPress,
  onDeliveryPress,
}: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.wrap, { paddingTop: insets.top + Spacing.two }]}>
      <View style={styles.topRow}>
        <View style={styles.brandMark}>
          <Image source={wineLogo} style={styles.logo} contentFit="contain" accessibilityLabel={AppName} />
          <Text style={styles.brandName}>{AppName}</Text>
        </View>
        <View style={styles.iconRow}>
          <IconBubble icon="bell" onPress={() => router.push(href('/notifications'))} />
          <IconBubble
            icon="cart"
            onPress={() => router.push(toCart())}
            badge={cartCount}
          />
        </View>
      </View>

      <Text style={styles.greeting}>{greeting}</Text>

      <Pressable style={styles.deliveryChip} onPress={onDeliveryPress}>
        <AppIcon name="location" size={14} color={Brand.primary} />
        <Text style={styles.deliveryText} numberOfLines={1}>{deliveryLabel}</Text>
        <AppIcon name="chevron-right" size={14} color={Brand.muted} />
      </Pressable>

      <Pressable style={styles.search} onPress={onSearchPress}>
        <AppIcon name="search" size={18} color={Brand.muted} />
        <Text style={styles.searchPlaceholder}>Search wines & experiences…</Text>
      </Pressable>
    </View>
  );
}

function IconBubble({
  icon,
  onPress,
  badge,
}: {
  icon: 'bell' | 'cart';
  onPress: () => void;
  badge?: number;
}) {
  return (
    <Pressable onPress={onPress} style={styles.iconBubble}>
      <AppIcon name={icon} size={20} color={Brand.ink} />
      {badge && badge > 0 ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge > 9 ? '9+' : badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.three,
    backgroundColor: Brand.cream,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.three,
  },
  brandMark: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logo: {
    width: 36,
    height: 36,
    borderRadius: 10,
  },
  brandName: {
    fontSize: 22,
    fontWeight: '700',
    color: Brand.ink,
    letterSpacing: -0.3,
  },
  iconRow: { flexDirection: 'row', gap: 10 },
  iconBubble: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Brand.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Brand.border,
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: Brand.primary,
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: { color: Brand.white, fontSize: 10, fontWeight: '700' },
  greeting: {
    fontSize: 28,
    fontWeight: '700',
    color: Brand.ink,
    letterSpacing: -0.5,
    marginBottom: Spacing.two,
  },
  deliveryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: Brand.white,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: Brand.border,
    marginBottom: Spacing.three,
    maxWidth: '100%',
  },
  deliveryText: {
    fontSize: 13,
    fontWeight: '600',
    color: Brand.charcoal,
    flexShrink: 1,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Brand.white,
    borderRadius: 16,
    paddingHorizontal: Spacing.three,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  searchPlaceholder: {
    color: Brand.muted,
    fontSize: 15,
    flex: 1,
  },
});
