import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { CartItemCard } from '@/components/cart/cart-item-card';
import { AppIcon } from '@/components/ui/app-icon';
import { ScreenHeader } from '@/components/ui/screen-header';
import { ErrorText, Money, PrimaryButton } from '@/components/ui/forms';
import { Brand, CardShadow } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { AppRoutes, toCheckout, wineRoute } from '@/lib/routes';
import { href } from '@/lib/href';
import { cartApi, unwrapCart } from '@/services/api';
import { ApiError, type Cart, type CartItem } from '@/services/api/types';

export default function CartScreen() {
  const { token } = useAuth();
  const insets = useSafeAreaInsets();
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [clearing, setClearing] = useState(false);

  const load = useCallback(async () => {
    if (!token) {
      setCart(null);
      setError('Sign in to view your cart and checkout.');
      setLoading(false);
      return;
    }

    setError(null);
    try {
      const raw = await cartApi.get();
      const data = unwrapCart(raw);
      setCart(data);
    } catch (e) {
      setCart(null);
      setError(e instanceof ApiError ? e.firstError() : 'Failed to load cart');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load();
    }, [load]),
  );

  async function changeQty(item: CartItem, quantity: number) {
    setBusyId(item.id);
    setError(null);
    try {
      const result = await cartApi.updateItem(item.id, quantity);
      setCart(unwrapCart(result));
    } catch (e) {
      setError(e instanceof ApiError ? e.firstError() : 'Update failed');
    } finally {
      setBusyId(null);
    }
  }

  async function clearCart() {
    setClearing(true);
    setError(null);
    try {
      const result = await cartApi.clear();
      setCart(unwrapCart(result));
    } catch (e) {
      setError(e instanceof ApiError ? e.firstError() : 'Could not clear cart');
    } finally {
      setClearing(false);
    }
  }

  const itemCount = cart?.item_count ?? 0;
  const hasItems = itemCount > 0;
  const listBottomPad = hasItems ? 160 + insets.bottom : 24 + insets.bottom;

  if (loading && !cart && token) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ActivityIndicator style={{ marginTop: 40 }} color={Brand.primary} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScreenHeader
        title="My Cart"
        subtitle={hasItems ? `${itemCount} item${itemCount === 1 ? '' : 's'}` : 'Your cellar is empty'}
        onBack={() => router.back()}
        right={
          hasItems ? (
            <Pressable onPress={clearCart} disabled={clearing} hitSlop={8}>
              <Text style={styles.clear}>{clearing ? 'Clearing…' : 'Clear'}</Text>
            </Pressable>
          ) : (
            <Pressable onPress={() => router.back()} hitSlop={8}>
              <Text style={styles.backLink}>Back</Text>
            </Pressable>
          )
        }
      />
      <View style={styles.errorWrap}>
        <ErrorText message={error} />
        {!token ? (
          <Pressable style={styles.signInCta} onPress={() => router.push('/(auth)/login')}>
            <Text style={styles.signInCtaText}>Sign in</Text>
          </Pressable>
        ) : null}
      </View>

      <FlatList
        data={cart?.items ?? []}
        keyExtractor={(item) => String(item.id)}
        style={styles.list}
        contentContainerStyle={[styles.listContent, { paddingBottom: listBottomPad }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={load} tintColor={Brand.primary} />
        }
        ListEmptyComponent={
          !loading ? (
            <View style={styles.empty} key="empty">
              <View style={styles.emptyIcon}>
                <AppIcon name="cart" size={28} color={Brand.primary} />
              </View>
              <Text style={styles.emptyTitle}>Your cart is empty</Text>
              <Text style={styles.emptyBody}>Add a bottle from the shop and it will show up here.</Text>
              <Pressable style={styles.emptyCta} onPress={() => router.push(href(AppRoutes.shop))}>
                <Text style={styles.emptyCtaText}>Browse wines</Text>
              </Pressable>
            </View>
          ) : undefined
        }
        renderItem={({ item }) => (
          <CartItemCard
            item={item}
            busy={busyId === item.id}
            onDecrement={() => changeQty(item, item.quantity - 1)}
            onIncrement={() => changeQty(item, item.quantity + 1)}
            onPress={() => {
              const wineId = item.variant?.wine?.id;
              if (wineId) router.push(wineRoute(wineId));
            }}
          />
        )}
      />

      {hasItems && cart ? (
        <View style={[styles.checkout, { paddingBottom: Math.max(insets.bottom, Spacing.three) }]}>
          <View style={styles.totalRow}>
            <View>
              <Text style={styles.totalLabel}>Subtotal</Text>
              <Text style={styles.deliveryNote}>Delivery calculated at checkout</Text>
            </View>
            <Money amount={cart.subtotal} currency={cart.currency} />
          </View>
          <PrimaryButton
            title="Proceed to Checkout"
            onPress={() => router.push(toCheckout())}
          />
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Brand.cream },
  errorWrap: { paddingHorizontal: Spacing.four },
  clear: {
    fontSize: 14,
    fontWeight: '700',
    color: Brand.primary,
  },
  backLink: {
    fontSize: 14,
    fontWeight: '700',
    color: Brand.muted,
  },
  signInCta: {
    alignSelf: 'flex-start',
    marginTop: Spacing.two,
    backgroundColor: Brand.primary,
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  signInCtaText: {
    color: Brand.white,
    fontWeight: '700',
    fontSize: 14,
  },
  list: { flex: 1 },
  listContent: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    flexGrow: 1,
  },
  empty: {
    alignItems: 'center',
    paddingTop: 56,
    paddingHorizontal: Spacing.four,
    gap: Spacing.two,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Brand.creamDark,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.two,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Brand.ink,
    letterSpacing: -0.3,
  },
  emptyBody: {
    fontSize: 14,
    color: Brand.muted,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 260,
  },
  emptyCta: {
    marginTop: Spacing.two,
    backgroundColor: Brand.primary,
    borderRadius: 14,
    paddingHorizontal: 22,
    paddingVertical: 12,
  },
  emptyCtaText: {
    color: Brand.white,
    fontWeight: '700',
    fontSize: 15,
  },
  checkout: {
    position: 'absolute',
    left: Spacing.four,
    right: Spacing.four,
    bottom: 0,
    backgroundColor: Brand.white,
    borderRadius: 24,
    padding: Spacing.three,
    gap: Spacing.three,
    ...CardShadow,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: Brand.ink,
  },
  deliveryNote: {
    fontSize: 12,
    color: Brand.muted,
    marginTop: 4,
  },
});