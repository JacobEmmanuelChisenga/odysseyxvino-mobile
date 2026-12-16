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

import {
  BookDateField,
  BookTimeField,
} from '@/components/experiences/book-date-time-fields';
import { ChefAssuranceCard } from '@/components/experiences/chef-assurance-card';
import { ExperienceCustomerLocationFields } from '@/components/experiences/experience-customer-location-card';
import { ExperienceVenueCard } from '@/components/experiences/experience-venue-card';
import {
  BookFormField,
  BookFormSection,
  BookSelectOption,
} from '@/components/experiences/book-form';
import { ScreenHeader } from '@/components/ui/screen-header';
import { AppIcon } from '@/components/ui/app-icon';
import { RemoteImage } from '@/components/ui/remote-image';
import { Brand, CardShadow } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { href } from '@/lib/href';
import { toMyExperiences } from '@/lib/routes';
import { notify } from '@/lib/notify';
import { getPackageGuestLabel, getPackageMeta } from '@/lib/package-meta';
import { getPackageLocationMode, packageRequiresCustomerAddress } from '@/lib/package-location';
import { getPackageImageUrl } from '@/lib/wine-image';
import { completeMobileMoneyCollection } from '@/lib/mobile-money-payment';
import { addressApi, experiencesApi, paymentsApi, unwrapResource } from '@/services/api';
import { ApiError, type Address, type Package, type PackageQuote } from '@/services/api/types';

function formatMoney(amount: number, currency: string): string {
  return `${currency} ${Number(amount).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

type AddonSelection = { addon_id: number; quantity: number };

function defaultBookingDate(): string {
  return new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
}

export default function BookExperienceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [pkg, setPkg] = useState<Package | null>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [guests, setGuests] = useState(2);
  const [menuId, setMenuId] = useState<number | undefined>();
  const [addressId, setAddressId] = useState<number | undefined>();
  const [locationNotes, setLocationNotes] = useState('');
  const [bookingDate, setBookingDate] = useState('');
  const [startTime, setStartTime] = useState('19:00');
  const [notes, setNotes] = useState('');
  const [addonQty, setAddonQty] = useState<Record<number, number>>({});
  const [quote, setQuote] = useState<PackageQuote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  const addonSelections = useMemo<AddonSelection[]>(
    () =>
      Object.entries(addonQty)
        .filter(([, qty]) => qty > 0)
        .map(([addonId, quantity]) => ({ addon_id: Number(addonId), quantity })),
    [addonQty],
  );

  useEffect(() => {
    (async () => {
      try {
        const packageId = Number(id);
        const [pkgRes, addressRes] = await Promise.all([
          experiencesApi.showPackage(packageId),
          addressApi.list().catch(() => ({ data: [] as Address[] })),
        ]);
        const record = unwrapResource(pkgRes as { data: Package } | Package);
        setPkg(record);
        setAddresses(addressRes.data ?? []);
        const needsGuestPricing =
          record.requirements?.guest_count ||
          record.pricing_type === 'per_person' ||
          record.pricing_type === 'per_unit';
        setGuests(needsGuestPricing ? (record.min_guests ?? 2) : 1);
        setBookingDate(defaultBookingDate());
        if (record.menus?.[0]) {
          setMenuId(record.menus.find((m) => m.is_default)?.id ?? record.menus[0].id);
        }
        const defaultAddress = addressRes.data?.find((a) => a.is_default) ?? addressRes.data?.[0];
        if (defaultAddress) setAddressId(defaultAddress.id);
      } finally {
        setInitializing(false);
      }
    })();
  }, [id]);

  useEffect(() => {
    if (!pkg) return;

    let active = true;

    (async () => {
      setQuoteLoading(true);
      setQuoteError(null);
      try {
        const res = await experiencesApi.quotePackage(pkg.id, { guests, addons: addonSelections });
        if (active) {
          setQuote(res.quote);
        }
      } catch (e) {
        if (active) {
          setQuote(null);
          setQuoteError(e instanceof ApiError ? e.firstError() : 'Could not update price');
        }
      } finally {
        if (active) {
          setQuoteLoading(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [pkg, guests, addonSelections]);

  function toggleAddon(addonId: number) {
    setAddonQty((prev) => {
      const current = prev[addonId] ?? 0;
      return { ...prev, [addonId]: current > 0 ? 0 : 1 };
    });
  }

  async function confirmBooking() {
    if (!pkg) return;
    if (!user) {
      setError('Please sign in to book an experience.');
      return;
    }

    if (packageRequiresCustomerAddress(pkg)) {
      const hasAddress = Boolean(addressId);
      const hasNotes = locationNotes.trim().length > 0;
      if (!hasAddress && !hasNotes) {
        setError('Choose a saved address or tell us where we should host this experience.');
        return;
      }
    }

    setLoading(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const atVenue = getPackageLocationMode(pkg) === 'at_venue';
      const res = await experiencesApi.createBooking(pkg.id, {
        guests,
        menu_id: menuId,
        address_id: atVenue ? undefined : addressId,
        booking_date: bookingDate || defaultBookingDate(),
        start_time: startTime,
        location_notes: atVenue ? undefined : locationNotes || undefined,
        notes,
        addons: addonSelections,
      });

      const booking = res.booking;
      if (!booking?.id) {
        throw new Error('Booking could not be created. Please try again.');
      }

      let paymentNote = '';
      if (booking.total > 0 && booking.payment_status === 'pending') {
        if (!user.phone) {
          paymentNote = ' Add your phone number in Profile to pay with MoMo.';
        } else {
          try {
            const payment = await paymentsApi.request({
              phone: user.phone,
              experience_booking_id: Number(booking.id),
            });
            const paymentResult = await completeMobileMoneyCollection(payment.payment);
            if (paymentResult.outcome === 'successful') {
              paymentNote = ' Payment confirmed.';
            } else if (paymentResult.outcome === 'pending') {
              paymentNote = ` ${paymentResult.message}`;
            } else {
              paymentNote = ' Payment was not completed. Pay from My Experiences.';
            }
          } catch (paymentError) {
            const paymentMessage =
              paymentError instanceof ApiError
                ? paymentError.firstError()
                : 'MoMo payment could not start.';
            setSuccessMessage(`Booking ${booking.booking_number} saved. Pay from My Experiences.`);
            setError(paymentMessage);
            notify(
              'Booking created',
              `${booking.booking_number} was saved, but payment could not start.`,
              () => router.replace(toMyExperiences()),
            );
            setTimeout(() => router.replace(toMyExperiences()), 1500);
            return;
          }
        }
      }

      const message = `Your experience is booked (${booking.booking_number}).${paymentNote}`;
      setSuccessMessage(message);
      notify('Booking confirmed', message, () => router.replace(toMyExperiences()));
      setTimeout(() => router.replace(toMyExperiences()), 1500);
    } catch (e) {
      setError(e instanceof ApiError ? e.firstError() : 'Booking failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  const minGuests = pkg?.min_guests ?? 1;
  const maxGuests = pkg?.max_guests ?? 99;
  const guestCountAffectsPrice =
    Boolean(pkg?.requirements?.guest_count) ||
    pkg?.pricing_type === 'per_person' ||
    pkg?.pricing_type === 'per_unit';
  const confirmLabel = pkg?.pricing_type === 'custom_quote' ? 'Request quote' : 'Confirm booking';
  const displayTotal = quote && !quote.requires_quote ? quote.total : null;
  const displayCurrency = quote?.currency ?? pkg?.currency ?? 'ZMW';
  const isPerPerson =
    pkg?.pricing_type === 'per_person' || pkg?.pricing_type === 'per_unit';
  const unitPrice = quote?.base_price ?? pkg?.base_price ?? 0;

  function guestSubtotalLabel(): string {
    if (isPerPerson && unitPrice > 0) {
      return `${guests} guests × ${formatMoney(unitPrice, displayCurrency)}`;
    }
    if (pkg?.pricing_type === 'fixed') {
      return `Package rate (${guests} guests)`;
    }
    if (pkg?.pricing_type === 'starting_from') {
      return `From rate (${guests} guests)`;
    }

    return `${guests} guests`;
  }
  const packageMeta = pkg ? getPackageMeta(pkg) : null;
  const guestRange = pkg ? getPackageGuestLabel(pkg) : null;
  const coverUri = pkg ? getPackageImageUrl(pkg.cover_image) : null;

  if (initializing || !pkg) {
    return (
      <View style={styles.loaderWrap}>
        <ActivityIndicator color={Brand.primary} size="large" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.page} edges={['top']}>
      <ScreenHeader title="Book experience" subtitle={pkg.name} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.summaryCard}>
          <View style={styles.summaryTop}>
            <RemoteImage
              uri={coverUri}
              style={styles.summaryImage}
              contentFit="cover"
              placeholderIcon="sparkles"
            />
            <View style={styles.summaryBody}>
              <Text style={styles.summaryLabel}>Experience</Text>
              <Text style={styles.summaryName} numberOfLines={2}>
                {pkg.name}
              </Text>
              {packageMeta ? (
                <Text style={styles.summaryMeta} numberOfLines={1}>
                  {packageMeta}
                </Text>
              ) : null}
            </View>
          </View>
          <View style={styles.summaryFooter}>
            <View style={styles.summaryPriceBlock}>
              <Text style={styles.summaryPrice} numberOfLines={1}>
                {pkg.display_price}
              </Text>
            </View>
            {guestRange ? (
              <View style={styles.summaryChip}>
                <AppIcon name="person" size={12} color={Brand.primary} />
                <Text style={styles.summaryChipText}>{guestRange}</Text>
              </View>
            ) : null}
          </View>
        </View>

        {guestCountAffectsPrice ? (
          <BookFormSection
            title="Guests"
            subtitle={`${minGuests}–${maxGuests} guests allowed`}
          >
            <View style={styles.stepperPill}>
              <Pressable
                onPress={() => setGuests((g) => Math.max(minGuests, g - 1))}
                style={[styles.stepBtn, styles.stepMinus]}
                hitSlop={8}
              >
                <AppIcon name="minus" size={16} color={Brand.primary} />
              </Pressable>
              <View style={styles.stepperValueWrap}>
                <Text style={styles.stepperValue}>{guests}</Text>
                <Text style={styles.stepperHint}>guests</Text>
              </View>
              <Pressable
                onPress={() => setGuests((g) => Math.min(maxGuests, g + 1))}
                style={[styles.stepBtn, styles.stepPlus]}
                hitSlop={8}
              >
                <AppIcon name="plus" size={16} color={Brand.white} />
              </Pressable>
            </View>
            {quoteError ? <Text style={styles.quoteErrorText}>{quoteError}</Text> : null}
            {isPerPerson ? (
              <Text style={styles.guestPriceHint}>
                Price is per guest — changing the count updates your total below.
              </Text>
            ) : null}
          </BookFormSection>
        ) : (
          <BookFormSection title="Package price" subtitle="One fixed price for this experience">
            <View style={styles.fixedPriceNote}>
              <AppIcon name="box" size={18} color={Brand.primary} />
              <Text style={styles.fixedPriceNoteText}>
                {pkg.name} is sold as a single package ({pkg.display_price}). You do not pay extra
                per guest — add more boxes by booking again if you need more than one.
              </Text>
            </View>
          </BookFormSection>
        )}

        <BookFormSection
          title="Date & time"
          subtitle={
            getPackageLocationMode(pkg) === 'at_venue'
              ? 'When will you join us?'
              : 'When should we come to you?'
          }
        >
          <BookDateField
            value={bookingDate}
            onChange={setBookingDate}
            minimumDate={new Date()}
          />
          <BookTimeField value={startTime} onChange={setStartTime} />
        </BookFormSection>

        {getPackageLocationMode(pkg) === 'at_venue' && pkg.venue ? (
          <BookFormSection title="Our venue" subtitle="You visit us — no address needed">
            <ExperienceVenueCard venue={pkg.venue} compact />
          </BookFormSection>
        ) : packageRequiresCustomerAddress(pkg) ? (
          <BookFormSection title="Your location" subtitle="We travel to you">
            <ExperienceCustomerLocationFields
              addresses={addresses}
              addressId={addressId}
              onSelectAddress={setAddressId}
              locationNotes={locationNotes}
              onChangeLocationNotes={setLocationNotes}
            />
          </BookFormSection>
        ) : null}

        {(pkg.menus?.length ?? 0) > 0 ? (
          <BookFormSection title="Menu" subtitle="Choose your dining menu">
            <View style={styles.optionList}>
              {pkg.menus!.map((menu) => (
                <BookSelectOption
                  key={menu.id}
                  title={menu.name}
                  subtitle={menu.main_course ?? menu.description ?? undefined}
                  selected={menuId === menu.id}
                  onPress={() => setMenuId(menu.id)}
                />
              ))}
            </View>
          </BookFormSection>
        ) : null}

        {pkg.requirements?.chef ? (
          <BookFormSection title="Your chef" subtitle="No chef selection needed">
            <ChefAssuranceCard variant="compact" />
          </BookFormSection>
        ) : null}

        {(pkg.addons?.length ?? 0) > 0 ? (
          <BookFormSection title="Add-ons" subtitle="Optional extras">
            <View style={styles.optionList}>
              {pkg.addons!.map((addon) => {
                const qty = addonQty[addon.id] ?? 0;
                return (
                  <BookSelectOption
                    key={addon.id}
                    title={addon.name}
                    subtitle={addon.description ?? undefined}
                    trailing={`${addon.currency} ${Number(addon.price).toFixed(2)}`}
                    selected={qty > 0}
                    onPress={() => toggleAddon(addon.id)}
                  />
                );
              })}
            </View>
          </BookFormSection>
        ) : null}

        <BookFormSection title="Special requests" subtitle="Allergies, preferences, or notes">
          <BookFormField
            label="Notes"
            value={notes}
            onChangeText={setNotes}
            placeholder="Tell us anything we should know…"
            multiline
          />
        </BookFormSection>

        {quote && !quote.requires_quote ? (
          <View style={styles.recapCard}>
            <Text style={styles.recapTitle}>Booking summary</Text>
            <View style={styles.recapRow}>
              <Text style={styles.recapLabel}>{guestSubtotalLabel()}</Text>
              <Text style={styles.recapValue}>
                {formatMoney(quote.base_total, displayCurrency)}
              </Text>
            </View>
            {quote.addons?.map((addon) => (
              <View key={addon.addon_id} style={styles.recapRow}>
                <Text style={styles.recapLabel} numberOfLines={1}>
                  {addon.name}
                  {addon.quantity > 1 ? ` × ${addon.quantity}` : ''}
                </Text>
                <Text style={styles.recapValue}>
                  {formatMoney(addon.line_total, displayCurrency)}
                </Text>
              </View>
            ))}
            <View style={[styles.recapRow, styles.recapTotalRow]}>
              <Text style={styles.recapTotalLabel}>Estimated total</Text>
              <Text style={styles.recapTotalValue}>
                {formatMoney(quote.total, displayCurrency)}
              </Text>
            </View>
          </View>
        ) : null}

      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, Spacing.two) }]}>
        {successMessage ? (
          <View style={styles.successBanner}>
            <AppIcon name="checkmark-circle" size={18} color={Brand.success} />
            <Text style={styles.successText}>{successMessage}</Text>
          </View>
        ) : null}
        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}
        <View style={styles.footerTop}>
          <View style={styles.footerPriceCol}>
            <Text style={styles.footerLabel}>
              {quote?.requires_quote ? 'Custom quote' : 'Estimated total'}
            </Text>
            <Text style={styles.footerAmount} numberOfLines={1}>
              {quoteLoading ? (
                'Updating…'
              ) : displayTotal != null ? (
                formatMoney(displayTotal, displayCurrency)
              ) : (
                pkg.display_price
              )}
            </Text>
            {displayTotal != null ? (
              <Text style={styles.footerHint}>
                {guestCountAffectsPrice
                  ? `${guests} guest${guests === 1 ? '' : 's'}`
                  : 'Fixed package price'}
                {quote && quote.addons_total > 0 ? ' · includes add-ons' : ''}
              </Text>
            ) : (
              <Text style={styles.footerHint}>We’ll confirm the final price with you</Text>
            )}
          </View>
        </View>
        <Pressable
          style={[styles.confirmBtn, loading && styles.confirmBtnDisabled]}
          onPress={confirmBooking}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={Brand.white} />
          ) : (
            <>
              <AppIcon name="checkmark" size={18} color={Brand.white} />
              <Text style={styles.confirmText}>{confirmLabel}</Text>
            </>
          )}
        </Pressable>
      </View>
    </SafeAreaView>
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
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    paddingBottom: 180,
  },
  loaderWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Brand.cream,
  },
  summaryCard: {
    backgroundColor: Brand.white,
    borderRadius: 24,
    overflow: 'hidden',
    marginBottom: Spacing.three,
    ...CardShadow,
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
  },
  summaryImage: {
    width: 72,
    height: 72,
    borderRadius: 18,
    backgroundColor: Brand.creamDark,
  },
  summaryBody: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  summaryName: {
    fontSize: 17,
    fontWeight: '700',
    color: Brand.ink,
    lineHeight: 22,
    letterSpacing: -0.3,
  },
  summaryMeta: {
    fontSize: 13,
    fontWeight: '600',
    color: Brand.muted,
    marginTop: 2,
  },
  summaryFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.three,
    borderTopWidth: 1,
    borderTopColor: Brand.border,
    paddingTop: Spacing.three,
    marginTop: -4,
  },
  summaryPriceBlock: {
    flex: 1,
    minWidth: 0,
  },
  summaryPrice: {
    fontSize: 18,
    fontWeight: '700',
    color: Brand.primary,
  },
  summaryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Brand.cream,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  summaryChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: Brand.charcoal,
  },
  stepperPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Brand.cream,
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  stepBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepMinus: {
    backgroundColor: Brand.white,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  stepPlus: {
    backgroundColor: Brand.primary,
  },
  stepperValueWrap: {
    alignItems: 'center',
    minWidth: 64,
  },
  stepperValue: {
    fontSize: 22,
    fontWeight: '700',
    color: Brand.ink,
    letterSpacing: -0.4,
  },
  stepperHint: {
    fontSize: 11,
    fontWeight: '600',
    color: Brand.muted,
    marginTop: 1,
  },
  optionList: {
    gap: Spacing.two,
  },
  quoteErrorText: {
    fontSize: 13,
    color: Brand.danger,
    marginTop: Spacing.two,
  },
  guestPriceHint: {
    fontSize: 13,
    color: Brand.muted,
    lineHeight: 19,
    marginTop: Spacing.two,
  },
  fixedPriceNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
    backgroundColor: Brand.cream,
    borderRadius: 14,
    padding: Spacing.three,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  fixedPriceNoteText: {
    flex: 1,
    fontSize: 14,
    color: Brand.charcoal,
    lineHeight: 21,
  },
  recapCard: {
    backgroundColor: Brand.white,
    borderRadius: 22,
    padding: Spacing.four,
    gap: 10,
    marginBottom: Spacing.two,
    ...CardShadow,
  },
  recapTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Brand.ink,
    letterSpacing: -0.2,
    marginBottom: 2,
  },
  recapRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  recapLabel: {
    flex: 1,
    minWidth: 0,
    fontSize: 14,
    color: Brand.muted,
    fontWeight: '500',
  },
  recapValue: {
    fontSize: 14,
    fontWeight: '700',
    color: Brand.ink,
  },
  recapTotalRow: {
    borderTopWidth: 1,
    borderTopColor: Brand.border,
    paddingTop: 10,
    marginTop: 4,
  },
  recapTotalLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Brand.ink,
  },
  recapTotalValue: {
    fontSize: 16,
    fontWeight: '800',
    color: Brand.primary,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    backgroundColor: '#ECFDF3',
    borderRadius: 14,
    padding: Spacing.two,
    marginBottom: Spacing.two,
  },
  successText: {
    flex: 1,
    color: Brand.success,
    fontWeight: '600',
    fontSize: 14,
    lineHeight: 20,
  },
  errorBanner: {
    backgroundColor: '#FEF2F2',
    borderRadius: 14,
    padding: Spacing.two,
    marginBottom: Spacing.two,
  },
  errorText: {
    color: Brand.danger,
    fontWeight: '600',
    fontSize: 14,
    lineHeight: 20,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    backgroundColor: Brand.white,
    borderTopWidth: 1,
    borderTopColor: Brand.border,
    gap: Spacing.two,
    ...CardShadow,
  },
  footerTop: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  footerPriceCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  footerLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  footerAmount: {
    fontSize: 22,
    fontWeight: '800',
    color: Brand.primary,
    letterSpacing: -0.4,
  },
  footerHint: {
    fontSize: 12,
    fontWeight: '500',
    color: Brand.muted,
  },
  confirmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Brand.primary,
    paddingVertical: 15,
    borderRadius: 999,
  },
  confirmBtnDisabled: {
    opacity: 0.75,
  },
  confirmText: {
    color: Brand.white,
    fontWeight: '700',
    fontSize: 16,
  },
});
