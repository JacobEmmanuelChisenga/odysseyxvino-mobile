import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OverlayBackButton } from '@/components/ui/screen-header';
import { ChefAssuranceCard } from '@/components/experiences/chef-assurance-card';
import { ExperienceVenueCard } from '@/components/experiences/experience-venue-card';
import { getPackageLocationMode } from '@/lib/package-location';
import { ExperienceDetailSection } from '@/components/experiences/experience-detail-section';
import { IncludedItemsList } from '@/components/experiences/included-items-list';
import { AppIcon } from '@/components/ui/app-icon';
import { RemoteImage } from '@/components/ui/remote-image';
import { Brand, CardShadow } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { getPackageGuestLabel, getPackageMeta } from '@/lib/package-meta';
import { getPackageImageUrl } from '@/lib/wine-image';
import { experiencesApi, unwrapResource } from '@/services/api';
import { ApiError, type Package } from '@/services/api/types';

export default function ExperienceDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const [pkg, setPkg] = useState<Package | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const result = await experiencesApi.showPackage(Number(id));
        setPkg(unwrapResource(result as { data: Package } | Package));
      } catch (e) {
        setError(e instanceof ApiError ? e.firstError() : 'Experience not found');
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  if (loading) {
    return (
      <View style={styles.loaderWrap}>
        <ActivityIndicator color={Brand.primary} size="large" />
      </View>
    );
  }

  if (!pkg) {
    return (
      <View style={styles.loaderWrap}>
        <Text style={styles.errorText}>{error ?? 'Not found'}</Text>
      </View>
    );
  }

  const meta = getPackageMeta(pkg);
  const guests = getPackageGuestLabel(pkg);
  const bookLabel = pkg.pricing_type === 'custom_quote' ? 'Request quote' : 'Book experience';
  const description = pkg.short_description ?? pkg.description;
  const showsChefSection = pkg.requirements?.chef;
  const includedItems = (pkg.included_items ?? []).filter((item) => item.included !== false);

  return (
    <View style={styles.page}>
      <OverlayBackButton />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroWrap}>
          <RemoteImage
            uri={getPackageImageUrl(pkg.cover_image)}
            style={styles.hero}
            contentFit="cover"
            placeholderIcon="sparkles"
          />
          <View style={styles.heroFade} />
        </View>

        <View style={styles.mainCard}>
          {meta ? <Text style={styles.meta}>{meta}</Text> : null}
          <Text style={styles.name}>{pkg.name}</Text>
          <Text style={styles.price}>{pkg.display_price}</Text>

          <View style={styles.chips}>
            {guests ? (
              <View style={styles.chip}>
                <AppIcon name="person" size={14} color={Brand.primary} />
                <Text style={styles.chipText}>{guests}</Text>
              </View>
            ) : null}
            {pkg.duration_minutes ? (
              <View style={styles.chip}>
                <AppIcon name="sparkles" size={14} color={Brand.primary} />
                <Text style={styles.chipText}>{Math.round(pkg.duration_minutes / 60)}h duration</Text>
              </View>
            ) : null}
            {pkg.category?.name ? (
              <View style={styles.chip}>
                <AppIcon name="experience" size={14} color={Brand.primary} />
                <Text style={styles.chipText}>{pkg.category.name}</Text>
              </View>
            ) : null}
          </View>

          {description ? <Text style={styles.desc}>{description}</Text> : null}
        </View>

        <View style={styles.sections}>
        {getPackageLocationMode(pkg) === 'at_venue' && pkg.venue ? (
          <ExperienceDetailSection title="Where it happens" subtitle="Visit our venue">
            <ExperienceVenueCard venue={pkg.venue} />
          </ExperienceDetailSection>
        ) : getPackageLocationMode(pkg) === 'at_customer' && pkg.requirements?.location ? (
          <ExperienceDetailSection title="Where it happens" subtitle="We come to you">
            <Text style={styles.atCustomerNote}>
              This experience is hosted at your home, office, or chosen venue in Zambia. You’ll confirm
              the address when you book.
            </Text>
          </ExperienceDetailSection>
        ) : null}

        {includedItems.length > 0 ? (
          <ExperienceDetailSection
            title="What's included"
            subtitle="Everything in your package price"
          >
            <IncludedItemsList items={includedItems} />
          </ExperienceDetailSection>
        ) : null}

        {pkg.menus && pkg.menus.length > 0 ? (
          <ExperienceDetailSection title="Menu options">
            <View style={styles.menuList}>
              {pkg.menus.map((menu) => (
                <View key={menu.id} style={styles.menuItem}>
                  <Text style={styles.menuName}>{menu.name}</Text>
                  {menu.description ? (
                    <Text style={styles.menuDesc} numberOfLines={2}>{menu.description}</Text>
                  ) : null}
                  {menu.is_default ? (
                    <Text style={styles.menuBadge}>Default menu</Text>
                  ) : null}
                </View>
              ))}
            </View>
          </ExperienceDetailSection>
        ) : null}

        {pkg.addons && pkg.addons.length > 0 ? (
          <ExperienceDetailSection title="Available addons">
            <View style={styles.addonList}>
              {pkg.addons.map((addon) => (
                <View key={addon.id} style={styles.addonRow}>
                  <View style={styles.addonInfo}>
                    <Text style={styles.addonName}>{addon.name}</Text>
                    {addon.description ? (
                      <Text style={styles.addonDesc} numberOfLines={2}>{addon.description}</Text>
                    ) : null}
                  </View>
                  <Text style={styles.addonPrice}>
                    {addon.currency} {Number(addon.price).toFixed(2)}
                  </Text>
                </View>
              ))}
            </View>
          </ExperienceDetailSection>
        ) : null}

        {showsChefSection ? (
          <ExperienceDetailSection title="Your chef" subtitle="Curated by our team">
            <ChefAssuranceCard />
          </ExperienceDetailSection>
        ) : null}
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, Spacing.two) }]}>
        <View style={styles.footerPriceCol}>
          <Text style={styles.footerLabel}>
            {pkg.pricing_type === 'custom_quote' ? 'Quote from' : 'From'}
          </Text>
          <Text style={styles.footerPrice}>{pkg.display_price}</Text>
        </View>
        <Pressable
          style={styles.bookBtn}
          onPress={() => {
            if (pkg.pricing_type === 'custom_quote') {
              router.push({ pathname: '/experience/quote-request', params: { id: String(pkg.id) } });
              return;
            }
            router.push({ pathname: '/experience/book', params: { id: String(pkg.id) } });
          }}
        >
          <Text style={styles.bookBtnText}>{bookLabel}</Text>
          <AppIcon name="chevron-right" size={18} color={Brand.white} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: Brand.cream,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingBottom: 120,
  },
  loaderWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Brand.cream,
    padding: Spacing.four,
  },
  errorText: {
    color: Brand.muted,
    fontSize: 16,
    textAlign: 'center',
  },
  heroWrap: {
    height: 280,
    backgroundColor: Brand.creamDark,
    position: 'relative',
  },
  hero: {
    width: '100%',
    height: '100%',
  },
  heroFade: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(26, 20, 18, 0.12)',
  },
  mainCard: {
    marginTop: -28,
    marginHorizontal: Spacing.four,
    backgroundColor: Brand.white,
    borderRadius: 24,
    padding: Spacing.four,
    gap: Spacing.two,
    marginBottom: Spacing.three,
    ...CardShadow,
  },
  meta: {
    fontSize: 12,
    fontWeight: '700',
    color: Brand.primary,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  name: {
    fontSize: 26,
    fontWeight: '700',
    color: Brand.ink,
    letterSpacing: -0.5,
    lineHeight: 32,
  },
  price: {
    fontSize: 22,
    fontWeight: '700',
    color: Brand.primary,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Brand.cream,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Brand.charcoal,
  },
  atCustomerNote: {
    fontSize: 14,
    lineHeight: 21,
    color: Brand.muted,
    fontWeight: '500',
  },
  desc: {
    fontSize: 15,
    lineHeight: 24,
    color: Brand.charcoal,
  },
  sections: {
    paddingHorizontal: Spacing.four,
    gap: Spacing.three,
  },
  menuList: {
    gap: Spacing.two,
  },
  menuItem: {
    gap: 4,
    paddingBottom: Spacing.two,
    borderBottomWidth: 1,
    borderBottomColor: Brand.border,
  },
  menuName: {
    fontSize: 16,
    fontWeight: '700',
    color: Brand.ink,
  },
  menuDesc: {
    fontSize: 14,
    color: Brand.muted,
    lineHeight: 20,
  },
  menuBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.primary,
    marginTop: 2,
  },
  addonList: {
    gap: Spacing.two,
  },
  addonRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  addonInfo: {
    flex: 1,
    gap: 2,
  },
  addonName: {
    fontSize: 15,
    fontWeight: '700',
    color: Brand.ink,
  },
  addonDesc: {
    fontSize: 13,
    color: Brand.muted,
    lineHeight: 18,
  },
  addonPrice: {
    fontSize: 14,
    fontWeight: '700',
    color: Brand.primary,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    backgroundColor: Brand.white,
    borderTopWidth: 1,
    borderTopColor: Brand.border,
    ...CardShadow,
  },
  footerPriceCol: {
    flex: 1,
    gap: 2,
  },
  footerLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Brand.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  footerPrice: {
    fontSize: 18,
    fontWeight: '700',
    color: Brand.primary,
  },
  bookBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Brand.primary,
    paddingHorizontal: Spacing.four,
    paddingVertical: 14,
    borderRadius: 999,
  },
  bookBtnText: {
    color: Brand.white,
    fontWeight: '700',
    fontSize: 15,
  },
});