import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { CartIconButton } from '@/components/cart/cart-icon-button';
import { OverlayTopActions } from '@/components/ui/screen-header';
import { AppIcon } from '@/components/ui/app-icon';
import { RemoteImage } from '@/components/ui/remote-image';
import { StarRating, StarRow } from '@/components/ui/rating';
import { ErrorText, Field, Money, PrimaryButton, SecondaryButton } from '@/components/ui/forms';
import { Brand, CardShadow } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { useCartSummary } from '@/hooks/use-cart-summary';
import { toCart } from '@/lib/routes';
import { href } from '@/lib/href';
import { addWineToCart, cartAddError } from '@/lib/cart';
import { parseFoodPairings } from '@/lib/media';
import { getWineImageUrl } from '@/lib/wine-image';
import { catalogApi, wishlistApi } from '@/services/api';
import { ApiError, type Wine, type WineReview } from '@/services/api/types';

export default function WineDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { itemCount, refresh: refreshCart } = useCartSummary();
  const [wine, setWine] = useState<Wine | null>(null);
  const [reviews, setReviews] = useState<WineReview[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [wishlisted, setWishlisted] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const wineId = Number(id);
        const [wineRes, reviewsRes, wishlistRes] = await Promise.all([
          catalogApi.showWine(wineId),
          catalogApi.wineReviews(wineId),
          wishlistApi.list().catch(() => ({ data: [] as Wine[] })),
        ]);
        setWine(wineRes.data);
        setReviews(reviewsRes.data ?? []);
        setWishlisted((wishlistRes.data ?? []).some((w) => w.id === wineId));
      } catch (e) {
        setError(e instanceof ApiError ? e.firstError() : 'Wine not found');
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  async function toggleWishlist() {
    if (!wine) return;
    try {
      if (wishlisted) {
        await wishlistApi.remove(wine.id);
        setWishlisted(false);
      } else {
        await wishlistApi.add(wine.id);
        setWishlisted(true);
      }
    } catch (e) {
      Alert.alert('Error', e instanceof ApiError ? e.firstError() : 'Could not update wishlist');
    }
  }

  async function submitReview() {
    if (!wine) return;
    setSubmittingReview(true);
    setError(null);
    try {
      const res = await catalogApi.upsertReview(wine.id, {
        rating: reviewRating,
        comment: reviewComment.trim() || undefined,
      });
      setReviews((prev) => {
        const without = prev.filter((r) => r.user?.id !== res.review.user?.id);
        return [res.review, ...without];
      });
      setReviewComment('');
      Alert.alert('Posted', 'Thank you for your review!');
    } catch (e) {
      setError(e instanceof ApiError ? e.firstError() : 'Could not post review');
    } finally {
      setSubmittingReview(false);
    }
  }

  async function addToCart() {
    if (!wine) return;
    setAdding(true);
    setError(null);
    setSuccess(null);
    try {
      const message = await addWineToCart(wine, quantity);
      setSuccess(message);
      await refreshCart();
    } catch (e) {
      setError(cartAddError(e));
    } finally {
      setAdding(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.loadingPage}>
        <ActivityIndicator size="large" color={Brand.primary} />
        <Text style={styles.loadingText}>Loading wine…</Text>
      </View>
    );
  }

  if (!wine) {
    return (
      <SafeAreaView style={styles.page} edges={['top', 'bottom']}>
        <OverlayTopActions />
        <View style={styles.emptyState}>
          <AppIcon name="wine" size={40} color={Brand.muted} />
          <Text style={styles.emptyTitle}>{error ?? 'Wine not found'}</Text>
          <SecondaryButton title="Back to shop" onPress={() => router.replace(href('/(tabs)/shop'))} />
        </View>
      </SafeAreaView>
    );
  }

  const variant = wine.variants?.find((v) => v.in_stock) ?? wine.variants?.[0];
  const price = variant?.selling_price ?? wine.price_from;
  const imageUri = getWineImageUrl(wine);
  const pairings = parseFoodPairings(wine.food_pairing);
  const previewReviews = reviews.slice(0, 3);
  const inStock = wine.in_stock !== false;
  const footerPad = Math.max(insets.bottom, Spacing.two);

  return (
    <View style={styles.page}>
      <OverlayTopActions
        right={
          <View style={styles.headerActions}>
            <Pressable
              onPress={toggleWishlist}
              style={styles.wishlistIconBtn}
              accessibilityRole="button"
              accessibilityLabel={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
            >
              <AppIcon
                name={wishlisted ? 'heart-filled' : 'heart'}
                size={20}
                color={wishlisted ? Brand.primary : Brand.ink}
              />
            </Pressable>
            <CartIconButton count={itemCount} />
          </View>
        }
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: footerPad + 120 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroCard}>
          <View style={styles.heroImageWrap}>
            <RemoteImage uri={imageUri} style={styles.heroImage} contentFit="contain" />
          </View>
          {!inStock ? (
            <View style={styles.oosBadge}>
              <Text style={styles.oosText}>Out of stock</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.summaryCard}>
          <Text style={styles.name}>{wine.name}</Text>
          {wine.brand?.name ? <Text style={styles.brand}>{wine.brand.name}</Text> : null}
          <Text style={styles.meta}>
            {[wine.category?.name, wine.region?.name].filter(Boolean).join(' · ')}
          </Text>

          <View style={styles.ratingRow}>
            <StarRating rating={wine.average_rating} count={wine.reviews_count} size={16} />
          </View>

          {price != null ? (
            <View style={styles.priceBlock}>
              <Money amount={price} currency={wine.currency} />
              {variant?.volume_ml != null ? (
                <Text style={styles.priceMeta}>per {variant.volume_ml}ml bottle</Text>
              ) : null}
            </View>
          ) : null}

          <View style={styles.specs}>
            {wine.alcohol_percentage != null && (
              <SpecChip icon="wine" label={`${wine.alcohol_percentage}% ABV`} />
            )}
            {variant?.volume_ml != null && <SpecChip icon="wine" label={`${variant.volume_ml}ml`} />}
            {wine.body ? <SpecChip icon="sparkles" label={wine.body} /> : null}
            {variant?.vintage ? <SpecChip icon="star" label={String(variant.vintage)} /> : null}
          </View>
        </View>

        {wine.description ? (
          <DetailSection title="About this wine">
            <Text style={styles.bodyText}>{wine.description}</Text>
          </DetailSection>
        ) : null}

        {pairings.length > 0 ? (
          <DetailSection title="Food pairing">
            <View style={styles.chipRow}>
              {pairings.map((item) => (
                <View key={item} style={styles.pairingChip}>
                  <AppIcon name="sparkles" size={12} color={Brand.primary} />
                  <Text style={styles.pairingLabel}>{item}</Text>
                </View>
              ))}
            </View>
          </DetailSection>
        ) : null}

        {wine.tasting_notes ? (
          <DetailSection title="Tasting notes">
            <Text style={styles.bodyText}>{wine.tasting_notes}</Text>
          </DetailSection>
        ) : null}

        <DetailSection
          title="Community reviews"
          subtitle={reviews.length > 0 ? `${reviews.length} review${reviews.length === 1 ? '' : 's'}` : undefined}
        >
          {previewReviews.length === 0 ? (
            <Text style={styles.muted}>No community reviews yet. Be the first to share your thoughts.</Text>
          ) : (
            previewReviews.map((review) => (
              <View key={review.id} style={styles.reviewCard}>
                <View style={styles.reviewTop}>
                  <View style={styles.reviewAuthorRow}>
                    <View style={styles.avatar}>
                      <AppIcon name="person" size={14} color={Brand.primary} />
                    </View>
                    <View style={styles.reviewMeta}>
                      <Text style={styles.reviewAuthor}>{review.user?.name ?? 'Customer'}</Text>
                      <StarRow rating={review.rating} size={12} />
                    </View>
                  </View>
                </View>
                {review.comment ? <Text style={styles.reviewBody}>{review.comment}</Text> : null}
              </View>
            ))
          )}
        </DetailSection>

        <DetailSection title="Write a review">
          <View style={styles.ratingPick}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Pressable key={n} onPress={() => setReviewRating(n)} hitSlop={4}>
                <AppIcon
                  name={reviewRating >= n ? 'star-filled' : 'star'}
                  size={30}
                  color={reviewRating >= n ? Brand.gold : Brand.border}
                />
              </Pressable>
            ))}
          </View>
          <Field
            label="Your review"
            value={reviewComment}
            onChangeText={setReviewComment}
            multiline
            placeholder="Share your experience with this wine..."
          />
          <PrimaryButton title="Post review" onPress={submitReview} loading={submittingReview} />
        </DetailSection>

        <Pressable
          onPress={() => router.push(href(`/community/create-post?wineId=${wine.id}`))}
          style={styles.communityCta}
        >
          <View style={styles.communityIcon}>
            <AppIcon name="message" size={18} color={Brand.primary} />
          </View>
          <View style={styles.communityCopy}>
            <Text style={styles.communityTitle}>Share to Community</Text>
            <Text style={styles.communitySub}>Tell fellow wine lovers about this bottle</Text>
          </View>
          <AppIcon name="chevron-right" size={18} color={Brand.muted} />
        </Pressable>
      </ScrollView>

      <View style={[styles.cartFooter, { paddingBottom: footerPad }]}>
        <ErrorText message={error} />
        {success ? (
          <Pressable onPress={() => router.push(toCart())} style={styles.successBanner}>
            <View style={styles.successLeft}>
              <AppIcon name="checkmark" size={16} color={Brand.success} />
              <Text style={styles.successText}>{success}</Text>
            </View>
            <View style={styles.successCta}>
              <Text style={styles.successAction}>View cart</Text>
              <AppIcon name="chevron-right" size={14} color={Brand.primary} />
            </View>
          </Pressable>
        ) : null}

        <View style={styles.footerRow}>
          <View style={styles.stepper}>
            <Pressable
              onPress={() => setQuantity((q) => Math.max(1, q - 1))}
              style={[styles.stepBtn, styles.stepMinus]}
              hitSlop={6}
            >
              <AppIcon name="minus" size={16} color={Brand.primary} />
            </Pressable>
            <Text style={styles.qtyValue}>{quantity}</Text>
            <Pressable
              onPress={() => setQuantity((q) => q + 1)}
              style={[styles.stepBtn, styles.stepPlus]}
              hitSlop={6}
            >
              <AppIcon name="plus" size={16} color={Brand.white} />
            </Pressable>
          </View>

          <Pressable
            onPress={addToCart}
            disabled={!inStock || adding}
            style={[styles.addBtn, (!inStock || adding) && styles.addBtnDisabled]}
          >
            {adding ? (
              <ActivityIndicator color={Brand.white} size="small" />
            ) : (
              <>
                <AppIcon name="cart" size={18} color={Brand.white} />
                <View style={styles.addBtnCopy}>
                  <Text style={styles.addBtnText} numberOfLines={1}>
                    {inStock ? 'Add to cart' : 'Out of stock'}
                  </Text>
                  {inStock && price != null ? (
                    <Text style={styles.addBtnPrice} numberOfLines={1}>
                      {wine.currency} {(price * quantity).toFixed(2)}
                    </Text>
                  ) : null}
                </View>
              </>
            )}
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function DetailSection({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.sectionCard}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
      </View>
      {children}
    </View>
  );
}

function SpecChip({
  label,
  icon,
}: {
  label: string;
  icon?: 'wine' | 'sparkles' | 'star';
}) {
  return (
    <View style={styles.specChip}>
      {icon ? <AppIcon name={icon} size={12} color={Brand.primary} /> : null}
      <Text style={styles.specText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: Brand.cream },
  scroll: { flex: 1 },
  content: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.six + Spacing.two,
    gap: Spacing.three,
  },
  loadingPage: {
    flex: 1,
    backgroundColor: Brand.cream,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  loadingText: { color: Brand.muted, fontWeight: '600' },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
    gap: Spacing.three,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Brand.charcoal,
    textAlign: 'center',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  wishlistIconBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.94)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Brand.border,
    ...CardShadow,
  },
  heroCard: {
    backgroundColor: Brand.white,
    borderRadius: 24,
    overflow: 'hidden',
    ...CardShadow,
  },
  heroImageWrap: {
    height: 300,
    backgroundColor: Brand.creamDark,
    padding: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroImage: { width: '100%', height: '100%' },
  oosBadge: {
    position: 'absolute',
    top: Spacing.three,
    left: Spacing.three,
    backgroundColor: 'rgba(89,13,34,0.92)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  oosText: { color: Brand.white, fontSize: 12, fontWeight: '700' },
  summaryCard: {
    backgroundColor: Brand.white,
    borderRadius: 24,
    padding: Spacing.four,
    gap: Spacing.two,
    ...CardShadow,
  },
  name: {
    fontSize: 26,
    fontWeight: '700',
    color: Brand.ink,
    letterSpacing: -0.4,
    lineHeight: 32,
  },
  brand: {
    fontSize: 14,
    fontWeight: '600',
    color: Brand.primary,
    marginTop: -4,
  },
  meta: {
    color: Brand.muted,
    fontSize: 14,
    fontWeight: '500',
  },
  ratingRow: { marginTop: Spacing.one },
  priceBlock: { gap: 2 },
  priceMeta: { fontSize: 13, color: Brand.muted, fontWeight: '500' },
  specs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: Spacing.one,
  },
  specChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Brand.cream,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  specText: { fontSize: 12, fontWeight: '700', color: Brand.charcoal },
  sectionCard: {
    backgroundColor: Brand.white,
    borderRadius: 22,
    padding: Spacing.four,
    gap: Spacing.two,
    ...CardShadow,
  },
  sectionHeader: {
    gap: 2,
  },
  sectionTitle: {
    fontWeight: '700',
    color: Brand.ink,
    fontSize: 17,
    letterSpacing: -0.2,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: Brand.muted,
    fontWeight: '600',
  },
  bodyText: {
    color: Brand.charcoal,
    lineHeight: 24,
    fontSize: 15,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pairingChip: {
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
  pairingLabel: { fontSize: 13, fontWeight: '600', color: Brand.ink },
  reviewCard: {
    backgroundColor: Brand.cream,
    borderRadius: 16,
    padding: Spacing.three,
    gap: Spacing.two,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  reviewTop: { gap: 4 },
  reviewAuthorRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Brand.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Brand.border,
  },
  reviewMeta: { gap: 2 },
  reviewAuthor: { fontWeight: '700', color: Brand.ink, fontSize: 14 },
  reviewBody: { color: Brand.charcoal, lineHeight: 22, fontSize: 14 },
  ratingPick: { flexDirection: 'row', gap: 6, marginBottom: Spacing.one },
  muted: { color: Brand.muted, lineHeight: 22, fontSize: 14 },
  communityCta: {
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
  communityIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Brand.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  communityCopy: { flex: 1, gap: 2 },
  communityTitle: { fontWeight: '700', color: Brand.ink, fontSize: 15 },
  communitySub: { fontSize: 13, color: Brand.muted },
  cartFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    backgroundColor: Brand.cream,
    borderTopWidth: 1,
    borderTopColor: Brand.border,
    gap: Spacing.two,
  },
  successBanner: {
    backgroundColor: '#E8F5E9',
    borderRadius: 14,
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderWidth: 1,
    borderColor: '#C8E6C9',
  },
  successLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minWidth: 0,
  },
  successText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: Brand.ink,
  },
  successCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  successAction: {
    fontSize: 13,
    fontWeight: '700',
    color: Brand.primary,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: Spacing.two,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Brand.white,
    borderRadius: 999,
    paddingHorizontal: 5,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: Brand.border,
    ...CardShadow,
  },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepMinus: {
    backgroundColor: Brand.cream,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  stepPlus: {
    backgroundColor: Brand.primary,
  },
  qtyValue: {
    fontWeight: '700',
    fontSize: 15,
    minWidth: 18,
    textAlign: 'center',
    color: Brand.ink,
  },
  addBtn: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Brand.primary,
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 12,
    ...CardShadow,
  },
  addBtnDisabled: {
    backgroundColor: Brand.muted,
    opacity: 0.85,
  },
  addBtnCopy: {
    flexShrink: 1,
    minWidth: 0,
  },
  addBtnText: {
    color: Brand.white,
    fontWeight: '700',
    fontSize: 14,
  },
  addBtnPrice: {
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '600',
    fontSize: 12,
    marginTop: 1,
  },
});
