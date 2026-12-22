import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ExperienceDetailSection } from '@/components/experiences/experience-detail-section';
import { ScreenHeader } from '@/components/ui/screen-header';
import { AppIcon } from '@/components/ui/app-icon';
import { RemoteImage } from '@/components/ui/remote-image';
import { StarRating } from '@/components/ui/rating';
import { Brand, CardShadow } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { href } from '@/lib/href';
import { toExperiences } from '@/lib/routes';
import { storageUrl } from '@/lib/media';
import { experiencesApi } from '@/services/api';
import type { Chef } from '@/services/api/types';

function parseChefBio(bio: string | null | undefined): {
  specialties: string[];
  about: string;
} {
  if (!bio?.trim()) {
    return { specialties: [], about: 'Professional private chef.' };
  }

  const match = bio.match(/Specialities:\s*([^.]+)/i);
  const specialties = match
    ? match[1]
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
    : [];

  const about = bio
    .replace(/Specialities:\s*[^.]+\.?\s*/i, '')
    .replace(/\[Demo profile[^\]]*\]/i, '')
    .trim();

  return {
    specialties,
    about: about || 'Experienced private chef for intimate dinners and curated tasting events.',
  };
}

export default function ChefProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const [chef, setChef] = useState<Chef | null>(null);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await experiencesApi.listChefs();
        const found = (res.data ?? []).find((c) => c.id === Number(id));
        setChef(found ?? null);
        setMissing(!found);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const { specialties, about } = useMemo(
    () => parseChefBio(chef?.bio),
    [chef?.bio],
  );

  const footerPad = Math.max(insets.bottom, Spacing.two);

  if (loading) {
    return (
      <SafeAreaView style={styles.page} edges={['top']}>
        <ScreenHeader title="Chef profile" />
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={Brand.primary} />
          <Text style={styles.loadingText}>Loading chef profile…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!chef || missing) {
    return (
      <SafeAreaView style={styles.page} edges={['top']}>
        <ScreenHeader title="Chef profile" />
        <View style={styles.centered}>
          <View style={styles.emptyIcon}>
            <AppIcon name="person" size={32} color={Brand.muted} />
          </View>
          <Text style={styles.emptyTitle}>Chef not found</Text>
          <Text style={styles.emptyBody}>This chef profile may no longer be available.</Text>
          <Pressable
            onPress={() => router.replace(toExperiences())}
            style={styles.secondaryBtn}
          >
            <Text style={styles.secondaryBtnText}>Browse experiences</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const isAvailable = chef.status === 'available';
  const photoUri = storageUrl(chef.photo);

  return (
    <View style={styles.page}>
      <SafeAreaView edges={['top']} style={styles.safeTop}>
        <ScreenHeader title="Chef profile" />
      </SafeAreaView>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: footerPad + 88 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroCard}>
          <RemoteImage
            uri={photoUri}
            style={styles.heroImage}
            contentFit="cover"
            placeholderIcon="person"
          />
          <View style={styles.heroFade} />
          {isAvailable ? (
            <View style={styles.availableBadge}>
              <Text style={styles.availableText}>Available</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.summaryCard}>
          <Text style={styles.name}>{chef.name}</Text>
          {chef.rating != null ? (
            <StarRating rating={chef.rating} size={16} />
          ) : null}

          <View style={styles.chips}>
            <View style={styles.chip}>
              <AppIcon name="location" size={14} color={Brand.primary} />
              <Text style={styles.chipText}>Zambia</Text>
            </View>
            <View style={styles.chip}>
              <AppIcon name="experience" size={14} color={Brand.primary} />
              <Text style={styles.chipText}>Private dining</Text>
            </View>
          </View>
        </View>

        {specialties.length > 0 ? (
          <ExperienceDetailSection title="Specialities">
            <View style={styles.specialtyRow}>
              {specialties.map((item) => (
                <View key={item} style={styles.specialtyChip}>
                  <AppIcon name="sparkles" size={12} color={Brand.primary} />
                  <Text style={styles.specialtyText}>{item}</Text>
                </View>
              ))}
            </View>
          </ExperienceDetailSection>
        ) : null}

        <ExperienceDetailSection title="About">
          <Text style={styles.aboutText}>{about}</Text>
        </ExperienceDetailSection>

        <Pressable
          onPress={() => router.push(toExperiences())}
          style={styles.exploreCard}
        >
          <View style={styles.exploreIcon}>
            <AppIcon name="sparkles" size={18} color={Brand.primary} />
          </View>
          <View style={styles.exploreCopy}>
            <Text style={styles.exploreTitle}>Wine & dine experiences</Text>
            <Text style={styles.exploreSub}>Browse dinners and tastings this chef can host</Text>
          </View>
          <AppIcon name="chevron-right" size={18} color={Brand.muted} />
        </Pressable>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: footerPad }]}>
        <Pressable
          onPress={() => router.push(toExperiences())}
          style={styles.bookBtn}
        >
          <AppIcon name="experience" size={18} color={Brand.white} />
          <Text style={styles.bookBtnText}>Book with this chef</Text>
          <AppIcon name="chevron-right" size={16} color={Brand.white} />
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
  safeTop: {
    backgroundColor: Brand.cream,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.four,
    gap: Spacing.three,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
    gap: Spacing.three,
  },
  loadingText: {
    color: Brand.muted,
    fontWeight: '600',
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Brand.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Brand.border,
    ...CardShadow,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Brand.ink,
  },
  emptyBody: {
    fontSize: 14,
    color: Brand.muted,
    textAlign: 'center',
    lineHeight: 20,
  },
  secondaryBtn: {
    paddingHorizontal: Spacing.four,
    paddingVertical: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Brand.border,
    backgroundColor: Brand.white,
  },
  secondaryBtnText: {
    color: Brand.primary,
    fontWeight: '700',
    fontSize: 14,
  },
  heroCard: {
    height: 260,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: Brand.creamDark,
    position: 'relative',
    ...CardShadow,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroFade: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(26, 20, 18, 0.18)',
  },
  availableBadge: {
    position: 'absolute',
    top: Spacing.three,
    right: Spacing.three,
    backgroundColor: 'rgba(89, 13, 34, 0.92)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  availableText: {
    color: Brand.white,
    fontSize: 12,
    fontWeight: '700',
  },
  summaryCard: {
    backgroundColor: Brand.white,
    borderRadius: 24,
    padding: Spacing.four,
    gap: Spacing.two,
    marginTop: -28,
    ...CardShadow,
  },
  name: {
    fontSize: 26,
    fontWeight: '700',
    color: Brand.ink,
    letterSpacing: -0.4,
    lineHeight: 32,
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
    borderWidth: 1,
    borderColor: Brand.border,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Brand.charcoal,
  },
  specialtyRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  specialtyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Brand.cream,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  specialtyText: {
    fontSize: 13,
    fontWeight: '600',
    color: Brand.ink,
  },
  aboutText: {
    fontSize: 15,
    lineHeight: 24,
    color: Brand.charcoal,
  },
  exploreCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    backgroundColor: Brand.white,
    borderRadius: 22,
    padding: Spacing.four,
    borderWidth: 1,
    borderColor: Brand.border,
    ...CardShadow,
  },
  exploreIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Brand.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exploreCopy: {
    flex: 1,
    gap: 2,
  },
  exploreTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Brand.ink,
  },
  exploreSub: {
    fontSize: 13,
    color: Brand.muted,
    lineHeight: 18,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    backgroundColor: Brand.white,
    borderTopWidth: 1,
    borderTopColor: Brand.border,
    ...CardShadow,
  },
  bookBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Brand.primary,
    borderRadius: 999,
    paddingVertical: 14,
    paddingHorizontal: Spacing.four,
  },
  bookBtnText: {
    color: Brand.white,
    fontWeight: '700',
    fontSize: 15,
  },
});
