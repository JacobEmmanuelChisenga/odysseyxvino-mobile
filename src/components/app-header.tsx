import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon, type AppIconName } from '@/components/ui/app-icon';
import { AppName, Brand, CardShadow } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { toCart } from '@/lib/routes';
import { href } from '@/lib/href';
import { wineLogo } from '@/lib/assets';

type Props = {
  greeting?: string;
  deliveryLabel?: string;
  cartCount?: number;
  showSearch?: boolean;
  showLogo?: boolean;
  onSearchPress?: () => void;
};

export function AppHeader({
  greeting,
  deliveryLabel = 'Detecting location…',
  cartCount = 0,
  showSearch = true,
  showLogo = true,
  onSearchPress,
}: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.wrap, { paddingTop: insets.top + Spacing.two }]}>
      {showLogo ? (
        <View style={styles.brandRow}>
          <ImageLogo />
          <View>
            <Text style={styles.brandName}>{AppName}</Text>
            <Text style={styles.brandTag}>Wine · Dine · Experiences</Text>
          </View>
        </View>
      ) : null}

      {greeting ? <Text style={styles.greeting}>{greeting}</Text> : null}

      <View style={styles.row}>
        <View style={styles.deliveryRow}>
          <AppIcon name="location" size={14} color={Brand.muted} />
          <Text style={styles.delivery}>Deliver to: {deliveryLabel}</Text>
        </View>
        <View style={styles.icons}>
          <HeaderIconButton icon="bell" onPress={() => router.push(href('/notifications'))} />
          <HeaderIconButton
            icon="cart"
            onPress={() => router.push(toCart())}
            badge={cartCount}
          />
        </View>
      </View>

      {showSearch ? (
        <Pressable onPress={onSearchPress} style={styles.search}>
          <Text style={styles.searchPlaceholder}>Search wines & experiences…</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function ImageLogo() {
  return <Image source={wineLogo} style={styles.logo} contentFit="contain" accessibilityLabel={AppName} />;
}

function HeaderIconButton({
  icon,
  onPress,
  badge,
}: {
  icon: AppIconName;
  onPress: () => void;
  badge?: number;
}) {
  return (
    <Pressable onPress={onPress} style={styles.iconBtn}>
      <AppIcon name={icon} size={22} color={Brand.ink} />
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
    paddingBottom: Spacing.two,
    backgroundColor: Brand.cream,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginBottom: Spacing.two,
  },
  logo: {
    width: 44,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Brand.border,
    backgroundColor: Brand.white,
  },
  brandName: {
    fontSize: 20,
    fontWeight: '700',
    color: Brand.primary,
  },
  brandTag: {
    fontSize: 12,
    color: Brand.muted,
    fontWeight: '500',
  },
  greeting: {
    fontSize: 22,
    fontWeight: '700',
    color: Brand.ink,
    marginBottom: Spacing.one,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.two,
  },
  deliveryRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  delivery: { fontSize: 13, color: Brand.muted, flex: 1 },
  icons: { flexDirection: 'row', gap: Spacing.two },
  iconBtn: { padding: 6 },
  badge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: Brand.primary,
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  search: {
    backgroundColor: Brand.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Brand.border,
    paddingHorizontal: Spacing.three,
    paddingVertical: 14,
    ...CardShadow,
  },
  searchPlaceholder: { color: Brand.muted, fontSize: 15 },
});
