import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CartIconButton } from '@/components/cart/cart-icon-button';
import { CartQuickBar } from '@/components/cart/cart-quick-bar';
import { CategoryCircle } from '@/components/home/category-circle';
import { ShopWineCard } from '@/components/shop/shop-wine-card';
import { AppIcon } from '@/components/ui/app-icon';
import { AppMarket, Brand } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { useCartSummary } from '@/hooks/use-cart-summary';
import { useBottomTabOffset } from '@/hooks/use-bottom-tab-offset';
import { toCart, wineRoute } from '@/lib/routes';
import { href } from '@/lib/href';
import { addWineToCart, cartAddError } from '@/lib/cart';
import { getCategoryImageUrl } from '@/lib/wine-image';
import { catalogApi } from '@/services/api';
import { type Wine, type WineCategory } from '@/services/api/types';

export default function ShopScreen() {
  const { category_id: categoryParam } = useLocalSearchParams<{ category_id?: string }>();
  const { itemCount, subtotal, currency, refresh: refreshCart } = useCartSummary();
  const listBottomInset = useBottomTabOffset(itemCount > 0 ? 92 : 16);
  const [wines, setWines] = useState<Wine[]>([]);
  const [categories, setCategories] = useState<WineCategory[]>([]);
  const [categoryId, setCategoryId] = useState<number | undefined>();
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const load = useCallback(async (search?: string, catId?: number, isRefresh = false) => {
    setError(null);
    if (!isRefresh) setLoading(true);
    try {
      const [wineRes, catRes] = await Promise.all([
        catalogApi.listWines({ q: search || undefined, category_id: catId }),
        catalogApi.categories(),
      ]);
      setWines(wineRes.data ?? []);
      setCategories(catRes.data ?? []);
    } catch {
      setError('Could not reach the API. Is Laravel running?');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (categoryParam) {
      setCategoryId(Number(categoryParam));
    }
  }, [categoryParam]);

  useFocusEffect(
    useCallback(() => {
      load(q, categoryId);
    }, [load, q, categoryId]),
  );

  const activeCategory = categories.find((c) => c.id === categoryId);

  useEffect(() => {
    if (!banner) return;
    const timer = setTimeout(() => setBanner(null), 5000);
    return () => clearTimeout(timer);
  }, [banner]);

  async function quickAdd(wine: Wine) {
    try {
      const message = await addWineToCart(wine, 1);
      setBanner({ type: 'ok', text: message });
      await refreshCart();
    } catch (e) {
      setBanner({ type: 'err', text: cartAddError(e) });
    }
  }

  function onSearch() {
    load(q, categoryId);
  }

  const listHeader = (
    <View style={styles.listHeader}>
      <View style={styles.searchRow}>
        <AppIcon name="search" size={18} color={Brand.muted} />
        <TextInput
          value={q}
          onChangeText={setQ}
          onSubmitEditing={onSearch}
          placeholder="Search wines…"
          placeholderTextColor={Brand.muted}
          style={styles.searchInput}
          returnKeyType="search"
        />
        {q.length > 0 ? (
          <Pressable onPress={() => { setQ(''); load('', categoryId); }} hitSlop={8}>
            <Text style={styles.clearBtn}>Clear</Text>
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryRow}
      >
        <CategoryCircle
          label="All"
          active={!categoryId}
          onPress={() => setCategoryId(undefined)}
        />
        {categories.map((cat) => (
          <CategoryCircle
            key={cat.id}
            label={cat.name}
            imageUrl={getCategoryImageUrl(cat)}
            active={categoryId === cat.id}
            onPress={() => setCategoryId(cat.id)}
          />
        ))}
      </ScrollView>

      <View style={styles.resultsRow}>
        <Text style={styles.resultsTitle}>
          {activeCategory ? activeCategory.name : 'All wines'}
        </Text>
        <Text style={styles.resultsCount}>{wines.length} items</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.pageHeader}>
        <View style={styles.headerRow}>
          <View style={styles.headerCopy}>
            <Text style={styles.title}>Shop</Text>
            <Text style={styles.subtitle}>Premium wines delivered across {AppMarket}</Text>
          </View>
          <CartIconButton count={itemCount} />
        </View>
      </View>
      {banner ? (
        <Pressable
          onPress={() => {
            if (banner.type === 'ok') router.push(toCart());
          }}
          style={[styles.banner, banner.type === 'err' ? styles.bannerErr : styles.bannerOk]}
        >
          <Text style={styles.bannerText}>{banner.text}</Text>
          {banner.type === 'ok' ? <Text style={styles.bannerAction}>View cart</Text> : null}
        </Pressable>
      ) : null}

      {loading && wines.length === 0 ? (
        <ActivityIndicator style={styles.loader} color={Brand.primary} />
      ) : (
        <FlatList
          data={wines}
          keyExtractor={(item) => String(item.id)}
          numColumns={2}
          columnWrapperStyle={styles.gridRow}
          style={styles.wineList}
          contentContainerStyle={[styles.list, { paddingBottom: listBottomInset }]}
          ListHeaderComponent={listHeader}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                load(q, categoryId, true);
              }}
              tintColor={Brand.primary}
            />
          }
          ListEmptyComponent={
            <Text style={styles.empty}>{error ?? 'No wines found.'}</Text>
          }
          renderItem={({ item }) => (
            <ShopWineCard
              wine={item}
              onPress={() => router.push(wineRoute(item.id))}
              onAdd={() => quickAdd(item)}
            />
          )}
        />
      )}

      <CartQuickBar itemCount={itemCount} subtotal={subtotal} currency={currency} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Brand.cream },
  pageHeader: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.one,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  headerCopy: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: Brand.ink,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    color: Brand.muted,
    marginTop: 4,
  },
  loader: { marginTop: 40 },
  wineList: { flex: 1 },
  list: {
    paddingHorizontal: Spacing.four,
  },
  listHeader: {
    marginBottom: Spacing.two,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Brand.white,
    borderRadius: 16,
    paddingHorizontal: Spacing.three,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: Brand.border,
    marginBottom: Spacing.three,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: Brand.ink,
    paddingVertical: 10,
  },
  clearBtn: {
    fontSize: 13,
    fontWeight: '700',
    color: Brand.primary,
  },
  categoryRow: {
    gap: Spacing.three,
    paddingRight: Spacing.two,
    marginBottom: Spacing.three,
  },
  resultsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.two,
  },
  resultsTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Brand.ink,
  },
  resultsCount: {
    fontSize: 13,
    color: Brand.muted,
    fontWeight: '600',
  },
  gridRow: {
    gap: Spacing.two,
  },
  empty: {
    textAlign: 'center',
    color: Brand.muted,
    marginTop: 40,
    paddingHorizontal: Spacing.four,
  },
  banner: {
    marginHorizontal: Spacing.four,
    marginBottom: Spacing.two,
    borderRadius: 14,
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  bannerOk: {
    backgroundColor: '#E8F5E9',
  },
  bannerErr: {
    backgroundColor: '#FDECEA',
  },
  bannerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: Brand.ink,
  },
  bannerAction: {
    fontSize: 13,
    fontWeight: '700',
    color: Brand.primary,
  },
});
