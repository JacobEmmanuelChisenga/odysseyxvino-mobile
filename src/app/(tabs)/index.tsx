import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CategoryCircle } from '@/components/home/category-circle';
import { HomeExperienceCard } from '@/components/home/home-experience-card';
import { HomeHeader } from '@/components/home/home-header';
import { HomeHero } from '@/components/home/home-hero';
import { HomeSectionHeader } from '@/components/home/home-section-header';
import { HomeWineCard } from '@/components/home/home-wine-card';
import { AppIcon } from '@/components/ui/app-icon';
import { AppMarket, Brand, CardShadow } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { getAuthToken } from '@/services/api/client';
import { useDeliveryLocality } from '@/hooks/use-delivery-locality';
import { href } from '@/lib/href';
import { experiencePackageRoute, toCart, toExperiences, wineRoute } from '@/lib/routes';
import { addWineToCart, cartAddError } from '@/lib/cart';
import { getCategoryImageUrl, getPackageImageUrl } from '@/lib/wine-image';
import { cartApi, catalogApi, experiencesApi, unwrapResource } from '@/services/api';
import { type Wine, type WineCategory } from '@/services/api/types';

export default function HomeScreen() {
  const { user } = useAuth();
  const { deliveryLabel } = useDeliveryLocality();
  const [featured, setFeatured] = useState<Wine[]>([]);
  const [categories, setCategories] = useState<WineCategory[]>([]);
  const [packages, setPackages] = useState<Awaited<ReturnType<typeof experiencesApi.listPackages>>['data']>([]);
  const [cartCount, setCartCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    try {
      const [winesRes, packagesRes, catRes] = await Promise.all([
        catalogApi.featured(),
        experiencesApi.listPackages({ page: 1 }),
        catalogApi.categories(),
      ]);
      setFeatured(winesRes.data ?? []);
      setCategories(catRes.data ?? []);
      setPackages((packagesRes.data ?? []).slice(0, 6));
      if (getAuthToken()) {
        try {
          const cart = unwrapResource(await cartApi.get());
          setCartCount(cart.item_count);
          if ((cart.item_count ?? 0) === 0) {
            setBanner((current) => (current?.type === 'ok' ? null : current));
          }
        } catch {
          setCartCount(0);
        }
      } else {
        setCartCount(0);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  useEffect(() => {
    if (!banner) return;
    const timer = setTimeout(() => setBanner(null), 5000);
    return () => clearTimeout(timer);
  }, [banner]);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const name = user?.name?.split(' ')[0] ?? 'there';
  const heroImage = packages[0] ? getPackageImageUrl(packages[0].cover_image) : null;

  async function quickAdd(wine: Wine) {
    try {
      const message = await addWineToCart(wine, 1);
      setCartCount((c) => c + 1);
      setBanner({ type: 'ok', text: message });
    } catch (e) {
      setBanner({ type: 'err', text: cartAddError(e) });
    }
  }

  function openCategory(category: WineCategory) {
    router.push(href(`/(tabs)/shop?category_id=${category.id}`));
  }

  return (
    <SafeAreaView style={styles.safe} edges={['left', 'right']}>
      <HomeHeader
        greeting={`${greeting}, ${name}`}
        deliveryLabel={deliveryLabel}
        cartCount={cartCount}
        onSearchPress={() => router.push(href('/(tabs)/shop'))}
        onDeliveryPress={() => router.push(href('/addresses'))}
      />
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

      {loading && featured.length === 0 ? (
        <ActivityIndicator color={Brand.primary} style={styles.loader} />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                load(true);
              }}
              tintColor={Brand.primary}
            />
          }
        >
          <HomeHero
            title="Make tonight special"
            subtitle={`Curated wine & private dining in ${AppMarket}`}
            cta="Explore experiences"
            imageUrl={heroImage}
            onPress={() => router.push(toExperiences())}
          />

          <HomeSectionHeader title="Shop by category" />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryRow}
          >
            {categories.map((cat) => (
              <CategoryCircle
                key={cat.id}
                label={cat.name}
                imageUrl={getCategoryImageUrl(cat)}
                onPress={() => openCategory(cat)}
              />
            ))}
          </ScrollView>

          <HomeSectionHeader
            title="Popular wines"
            subtitle="Curated for you"
            actionLabel="See all"
            onAction={() => router.push(href('/(tabs)/shop'))}
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.hScroll}
          >
            {featured.map((wine) => (
              <HomeWineCard
                key={wine.id}
                wine={wine}
                onPress={() => router.push(wineRoute(wine.id))}
                onAdd={() => quickAdd(wine)}
              />
            ))}
          </ScrollView>

          <HomeSectionHeader
            title="Experiences"
            subtitle="Wine & dine packages"
            actionLabel="See all"
            onAction={() => router.push(toExperiences())}
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.hScroll}
          >
            {packages.map((pkg) => (
              <HomeExperienceCard
                key={pkg.id}
                package={pkg}
                onPress={() => router.push(experiencePackageRoute(pkg.id))}
              />
            ))}
          </ScrollView>

          <Pressable
            style={styles.communityCard}
            onPress={() => router.push(href('/(tabs)/community'))}
          >
            <View style={styles.communityIcon}>
              <AppIcon name="message" size={22} color={Brand.primary} />
            </View>
            <View style={styles.communityText}>
              <Text style={styles.communityTitle}>Join the community</Text>
              <Text style={styles.communitySub}>See what people are drinking and pairings they love</Text>
            </View>
            <AppIcon name="chevron-right" size={18} color={Brand.muted} />
          </Pressable>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Brand.cream },
  loader: { marginTop: 40 },
  content: {
    paddingHorizontal: Spacing.four,
    paddingBottom: 110,
  },
  categoryRow: {
    gap: Spacing.three,
    paddingRight: Spacing.four,
    marginBottom: Spacing.four,
  },
  hScroll: {
    paddingRight: Spacing.four,
    marginBottom: Spacing.four,
  },
  communityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    backgroundColor: Brand.white,
    borderRadius: 20,
    padding: Spacing.three,
    borderWidth: 1,
    borderColor: Brand.border,
    ...CardShadow,
  },
  communityIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Brand.creamDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  communityText: { flex: 1, gap: 4 },
  communityTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Brand.ink,
  },
  communitySub: {
    fontSize: 13,
    color: Brand.muted,
    lineHeight: 18,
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
