import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/components/ui/app-icon';
import { Brand, CardShadow } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { useBottomTabOffset } from '@/hooks/use-bottom-tab-offset';
import { href } from '@/lib/href';
import { toCart, toCheckout } from '@/lib/routes';

export function CartQuickBar({
  itemCount,
  subtotal,
  currency = 'ZMW',
}: {
  itemCount: number;
  subtotal: number;
  currency?: string;
}) {
  const bottom = useBottomTabOffset(6);
  const { token } = useAuth();

  if (itemCount <= 0) return null;

  function openCart() {
    router.push(toCart());
  }

  function openCheckout() {
    router.push(token ? toCheckout() : href('/(auth)/login'));
  }

  return (
    <View style={[styles.wrap, { bottom }]} pointerEvents="box-none">
      <View style={styles.card}>
        <Pressable
          onPress={openCart}
          style={({ pressed }) => [styles.summary, pressed && styles.summaryPressed]}
          accessibilityRole="button"
          accessibilityLabel={`View cart, ${itemCount} items, ${currency} ${Number(subtotal).toFixed(2)}`}
        >
          <View style={styles.iconWell}>
            <AppIcon name="cart" size={20} color={Brand.primary} />
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{itemCount > 99 ? '99+' : itemCount}</Text>
            </View>
          </View>
          <View style={styles.copy}>
            <Text style={styles.eyebrow}>Your cart</Text>
            <Text style={styles.meta} numberOfLines={1}>
              {itemCount} item{itemCount === 1 ? '' : 's'} · {currency} {Number(subtotal).toFixed(2)}
            </Text>
          </View>
          <AppIcon name="chevron-right" size={18} color={Brand.muted} />
        </Pressable>

        <View style={styles.divider} />

        <Pressable
          onPress={openCheckout}
          style={({ pressed }) => [styles.checkoutBtn, pressed && styles.checkoutPressed]}
          accessibilityRole="button"
          accessibilityLabel="Proceed to checkout"
        >
          <Text style={styles.checkoutText}>Checkout</Text>
          <AppIcon name="chevron-right" size={16} color={Brand.white} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: Spacing.four,
    right: Spacing.four,
    zIndex: 30,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'stretch',
    backgroundColor: Brand.white,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Brand.border,
    overflow: 'hidden',
    minHeight: 58,
    ...CardShadow,
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 24,
  },
  summary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingLeft: Spacing.three,
    paddingRight: 8,
    minWidth: 0,
  },
  summaryPressed: {
    backgroundColor: Brand.creamDark,
  },
  iconWell: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(155, 1, 29, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -5,
    right: -5,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Brand.primary,
    borderWidth: 2,
    borderColor: Brand.white,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  badgeText: {
    color: Brand.white,
    fontSize: 10,
    fontWeight: '800',
  },
  copy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  meta: {
    fontSize: 15,
    fontWeight: '700',
    color: Brand.ink,
  },
  divider: {
    width: StyleSheet.hairlineWidth,
    backgroundColor: Brand.border,
    marginVertical: 10,
  },
  checkoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: Brand.primary,
    paddingHorizontal: 18,
    paddingVertical: 12,
    alignSelf: 'stretch',
  },
  checkoutPressed: {
    backgroundColor: Brand.primaryDark,
  },
  checkoutText: {
    color: Brand.white,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
});