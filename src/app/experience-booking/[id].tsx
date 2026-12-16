import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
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

import { ExperienceBookingTimeline } from '@/components/experiences/experience-booking-timeline';
import { ExperienceDetailSection } from '@/components/experiences/experience-detail-section';
import { OrderStatusBadge } from '@/components/orders/order-status-badge';
import { AppIcon } from '@/components/ui/app-icon';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Money } from '@/components/ui/forms';
import { Brand, CardShadow } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { notify } from '@/lib/notify';
import { getBookingLocationLabel } from '@/lib/package-location';
import { experiencePackageRoute } from '@/lib/routes';
import { MobileMoneyMethodPicker } from '@/components/payments/mobile-money-method-picker';
import { completeMobileMoneyCollection } from '@/lib/mobile-money-payment';
import { type MobileMoneyPaymentMethod } from '@/lib/mobile-money-methods';
import { experiencesApi, paymentsApi, unwrapResource } from '@/services/api';
import { ApiError, type ExperienceBooking } from '@/services/api/types';

function formatDateLabel(value?: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatTimeLabel(value?: string | null): string | null {
  if (!value) return null;
  const parts = value.split(':');
  if (parts.length < 2) return value;
  const date = new Date();
  date.setHours(Number(parts[0]), Number(parts[1]), 0, 0);
  return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

function InfoTile({
  icon,
  label,
  value,
  subtitle,
}: {
  icon: 'person' | 'calendar' | 'clock' | 'location' | 'wine' | 'sparkles';
  label: string;
  value: string;
  subtitle?: string;
}) {
  return (
    <View style={styles.infoTile}>
      <View style={styles.infoIcon}>
        <AppIcon name={icon} size={18} color={Brand.primary} />
      </View>
      <View style={styles.infoCopy}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
        {subtitle ? <Text style={styles.infoSub}>{subtitle}</Text> : null}
      </View>
    </View>
  );
}

function SummaryLine({
  label,
  amount,
  currency,
}: {
  label: string;
  amount: number;
  currency: string;
}) {
  return (
    <View style={styles.summaryLine}>
      <Text style={styles.summaryLineLabel}>{label}</Text>
      <Text style={styles.summaryLineValue}>
        {currency} {Number(amount).toFixed(2)}
      </Text>
    </View>
  );
}

export default function ExperienceBookingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [booking, setBooking] = useState<ExperienceBooking | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<MobileMoneyPaymentMethod>('mtn_momo');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await experiencesApi.showBooking(Number(id));
        setBooking(unwrapResource(res as { data: ExperienceBooking } | ExperienceBooking));
      } catch (e) {
        setLoadError(e instanceof ApiError ? e.firstError() : 'Booking not found');
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  async function cancelBooking() {
    if (!booking) return;

    setCancelling(true);
    setError(null);
    setMessage(null);
    try {
      const res = await experiencesApi.cancelBooking(booking.id);
      setBooking(res.booking);
      setMessage(res.message ?? 'Experience booking cancelled.');
      notify('Cancelled', res.message ?? 'Your experience booking was cancelled.');
    } catch (e) {
      setError(e instanceof ApiError ? e.firstError() : 'Could not cancel booking');
    } finally {
      setCancelling(false);
    }
  }

  function confirmCancelBooking() {
    const body =
      booking?.payment_status === 'paid'
        ? 'Your booking will be cancelled and your payment refunded. To change date, time, or guests, book the experience again.'
        : 'This booking will be removed. To choose different details, book the experience again.';
    Alert.alert(
      'Cancel this booking?',
      body,
      [
        { text: 'Keep booking', style: 'cancel' },
        {
          text: 'Cancel booking',
          style: 'destructive',
          onPress: () => {
            void cancelBooking();
          },
        },
      ],
    );
  }

  async function payNow() {
    if (!booking || !user?.phone) {
      setError('Add your phone number in Profile to pay with MoMo.');
      return;
    }

    setPaying(true);
    setError(null);
    setMessage(null);
    try {
      const requested = await paymentsApi.request({
        phone: user.phone,
        experience_booking_id: Number(booking.id),
        payment_method: paymentMethod,
      });
      const paymentResult = await completeMobileMoneyCollection(requested.payment);
      if (paymentResult.outcome === 'pending') {
        setMessage(paymentResult.message);
      }
      const refreshed = await experiencesApi.showBooking(booking.id);
      setBooking(unwrapResource(refreshed as { data: ExperienceBooking } | ExperienceBooking));
      setMessage('Payment confirmed. Your experience is booked.');
      notify('Paid', 'Your experience booking is confirmed.');
    } catch (e) {
      const err = e instanceof ApiError ? e.firstError() : 'Try again';
      setError(err);
      notify('Payment failed', err);
    } finally {
      setPaying(false);
    }
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.page} edges={['top']}>
        <ScreenHeader title="Experience booking" onBack={() => router.back()} />
        <View style={styles.centered}>
          <ActivityIndicator color={Brand.primary} size="large" />
        </View>
      </SafeAreaView>
    );
  }

  if (!booking) {
    return (
      <SafeAreaView style={styles.page} edges={['top']}>
        <ScreenHeader title="Experience booking" onBack={() => router.back()} />
        <View style={styles.centered}>
          <Text style={styles.loadError}>{loadError ?? 'Booking not found'}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const dateLabel = formatDateLabel(booking.booking_date);
  const startLabel = formatTimeLabel(booking.start_time);
  const endLabel = formatTimeLabel(booking.end_time);
  const isCancelled = booking.status === 'cancelled';
  const isRefunded = booking.payment_status === 'refunded';
  const needsPayment =
    !isCancelled && booking.payment_status === 'pending' && booking.total > 0;
  const canCancel = booking.can_cancel === true;
  const packageId = booking.package_id;
  const hasAddons = (booking.addons ?? []).length > 0;
  const needsChef = booking.assignment_status !== 'not_required';
  const awaitingChef = booking.assignment_status === 'awaiting_assignment';
  const footerPad = Math.max(insets.bottom, Spacing.two);

  return (
    <View style={styles.page}>
      <SafeAreaView edges={['top']} style={styles.safeTop}>
        <ScreenHeader
          title="Experience booking"
          subtitle={booking.booking_number}
          onBack={() => router.back()}
        />
      </SafeAreaView>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: needsPayment ? footerPad + 196 : Spacing.four + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {needsPayment ? (
          <View style={styles.pendingBanner}>
            <Text style={styles.pendingBannerText}>
              Payment pending — complete mobile money to confirm your experience
            </Text>
          </View>
        ) : booking.payment_status === 'paid' ? (
          <View style={styles.paidBanner}>
            <AppIcon name="checkmark-circle" size={18} color={Brand.white} />
            <Text style={styles.paidBannerText}>Payment received</Text>
          </View>
        ) : null}

        <View style={styles.heroCard}>
          <View style={styles.heroTop}>
            <View style={styles.heroIcon}>
              <AppIcon name="sparkles" size={26} color={Brand.primary} />
            </View>
            <View style={styles.heroBody}>
              <Text style={styles.heroLabel}>Experience booking</Text>
              <Text style={styles.heroTitle}>{booking.package_name}</Text>
              {(dateLabel || startLabel) ? (
                <Text style={styles.heroSchedule} numberOfLines={2}>
                  {[dateLabel, startLabel].filter(Boolean).join(' · ')}
                </Text>
              ) : null}
            </View>
          </View>

          <View style={styles.heroMeta}>
            <View style={styles.badgeRow}>
              <OrderStatusBadge status={booking.status} />
              {needsPayment ? (
                <OrderStatusBadge status="pending_payment" />
              ) : (
                <OrderStatusBadge status={booking.payment_status} />
              )}
              {awaitingChef ? <OrderStatusBadge status="awaiting_assignment" /> : null}
            </View>
            <View style={styles.heroTotal}>
              <Text style={styles.heroTotalLabel}>Total</Text>
              <Money amount={booking.total} currency={booking.currency} />
            </View>
          </View>
        </View>

        {isCancelled || isRefunded ? (
          <View style={styles.cancelBanner}>
            <Text style={styles.cancelBannerText}>
              {isRefunded
                ? 'This booking was cancelled and refunded.'
                : 'This experience booking was cancelled.'}
            </Text>
            {packageId ? (
              <Pressable
                style={styles.rebookBtn}
                onPress={() => router.push(experiencePackageRoute(packageId))}
              >
                <Text style={styles.rebookBtnText}>Book this experience again</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {canCancel ? (
          <View style={styles.cancelBlock}>
            <Pressable
              style={[styles.cancelBtn, cancelling && styles.cancelBtnDisabled]}
              onPress={confirmCancelBooking}
              disabled={cancelling}
            >
              {cancelling ? (
                <ActivityIndicator color={Brand.danger} />
              ) : (
                <Text style={styles.cancelBtnText}>Cancel booking</Text>
              )}
            </Pressable>
            <Text style={styles.cancelHint}>
              Bookings cannot be edited. To change date, time, or guests, cancel and book again.
            </Text>
          </View>
        ) : null}

        {!canCancel && !isCancelled && booking.payment_status === 'paid' ? (
          <View style={styles.supportNote}>
            <Text style={styles.supportNoteText}>
              This booking can no longer be cancelled in the app. Contact Odyssey X Vino if you need
              help.
            </Text>
          </View>
        ) : null}

        {awaitingChef && booking.payment_status === 'paid' ? (
          <View style={styles.noticeBanner}>
            <AppIcon name="person" size={18} color={Brand.primary} />
            <View style={styles.noticeCopy}>
              <Text style={styles.noticeTitle}>Chef assignment in progress</Text>
              <Text style={styles.noticeBody}>
                Odyssey X Vino will assign a qualified chef and confirm your experience shortly.
              </Text>
            </View>
          </View>
        ) : null}

        <ExperienceDetailSection title="Your experience" subtitle="Booking progress">
          <ExperienceBookingTimeline booking={booking} />
        </ExperienceDetailSection>

        <ExperienceDetailSection title="Schedule & details" subtitle="When & where">
          <View style={styles.scheduleStack}>
            {dateLabel ? (
              <View style={styles.scheduleChip}>
                <View style={styles.scheduleChipIcon}>
                  <AppIcon name="calendar" size={18} color={Brand.primary} />
                </View>
                <View style={styles.scheduleChipCopy}>
                  <Text style={styles.scheduleChipLabel}>Date</Text>
                  <Text style={styles.scheduleChipValue}>{dateLabel}</Text>
                </View>
              </View>
            ) : null}
            {startLabel ? (
              <View style={styles.scheduleChip}>
                <View style={styles.scheduleChipIcon}>
                  <AppIcon name="clock" size={18} color={Brand.primary} />
                </View>
                <View style={styles.scheduleChipCopy}>
                  <Text style={styles.scheduleChipLabel}>Start time</Text>
                  <Text style={styles.scheduleChipValue}>{startLabel}</Text>
                </View>
              </View>
            ) : null}
          </View>

          <View style={styles.infoList}>
            <InfoTile
              icon="person"
              label="Guests"
              value={`${booking.guests} guest${booking.guests === 1 ? '' : 's'}`}
            />
            {booking.chef ? (
              <InfoTile
                icon="sparkles"
                label="Your chef"
                value={booking.chef.name}
                subtitle="Assigned by Odyssey X Vino"
              />
            ) : needsChef && booking.payment_status === 'paid' ? (
              <InfoTile
                icon="person"
                label="Your chef"
                value="Assignment in progress"
                subtitle="We'll notify you when your chef is confirmed"
              />
            ) : null}
            {booking.menu ? <InfoTile icon="wine" label="Menu" value={booking.menu.name} /> : null}
            {getBookingLocationLabel(booking) ? (
              <InfoTile
                icon="location"
                label={booking.fulfilment_location_mode === 'at_venue' ? 'Our venue' : 'Your location'}
                value={getBookingLocationLabel(booking)!}
                subtitle={
                  booking.fulfilment_location_mode === 'at_venue'
                    ? 'Please arrive on time'
                    : 'We come to this address or area'
                }
              />
            ) : null}
            {endLabel && startLabel ? (
              <InfoTile icon="clock" label="Estimated end" value={endLabel} subtitle="Includes service time" />
            ) : null}
          </View>
        </ExperienceDetailSection>

        {hasAddons ? (
          <ExperienceDetailSection title="Add-ons">
            <View style={styles.addonList}>
              {booking.addons!.map((addon, index) => (
                <View key={`${addon.name}-${index}`} style={styles.addonCard}>
                  <View style={styles.addonIcon}>
                    <AppIcon name="sparkles" size={14} color={Brand.primary} />
                  </View>
                  <View style={styles.addonBody}>
                    <Text style={styles.addonName}>{addon.name}</Text>
                    <Text style={styles.addonMeta}>
                      × {addon.quantity} · {booking.currency} {Number(addon.price).toFixed(2)}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </ExperienceDetailSection>
        ) : null}

        <ExperienceDetailSection title="Payment summary">
          <SummaryLine label="Experience" amount={booking.subtotal} currency={booking.currency} />
          {booking.addons_total > 0 ? (
            <SummaryLine label="Add-ons" amount={booking.addons_total} currency={booking.currency} />
          ) : null}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Money amount={booking.total} currency={booking.currency} />
          </View>
        </ExperienceDetailSection>

        {message ? (
          <View style={styles.successBanner}>
            <AppIcon name="checkmark-circle" size={18} color={Brand.success} />
            <Text style={styles.successText}>{message}</Text>
          </View>
        ) : null}
        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}
      </ScrollView>

      {needsPayment ? (
        <View style={[styles.footer, { paddingBottom: footerPad }]}>
          <View style={styles.footerInner}>
            <View style={styles.footerAmountRow}>
              <View style={styles.footerPriceCol}>
                <Text style={styles.footerLabel}>Amount due</Text>
                <Money amount={booking.total} currency={booking.currency} />
              </View>
            </View>
            <MobileMoneyMethodPicker value={paymentMethod} onChange={setPaymentMethod} />
            <Pressable
              style={[styles.payBtn, paying && styles.payBtnDisabled]}
              onPress={payNow}
              disabled={paying}
            >
              {paying ? (
                <ActivityIndicator color={Brand.white} />
              ) : (
                <>
                  <AppIcon name="phone" size={16} color={Brand.white} />
                  <Text style={styles.payBtnText}>Pay with mobile money</Text>
                </>
              )}
            </Pressable>
          </View>
        </View>
      ) : null}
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
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
  },
  loadError: {
    color: Brand.muted,
    fontSize: 16,
    textAlign: 'center',
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    gap: Spacing.three,
  },
  cancelBanner: {
    backgroundColor: '#FFF0F2',
    borderRadius: 14,
    padding: Spacing.three,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  cancelBannerText: {
    color: Brand.danger,
    fontWeight: '700',
    textAlign: 'center',
    fontSize: 14,
  },
  rebookBtn: {
    marginTop: Spacing.two,
    alignSelf: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: Brand.primary,
  },
  rebookBtnText: {
    color: Brand.white,
    fontWeight: '700',
    fontSize: 14,
  },
  cancelBlock: {
    gap: Spacing.two,
  },
  cancelHint: {
    color: Brand.muted,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  cancelBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: Brand.danger,
    backgroundColor: Brand.white,
  },
  cancelBtnDisabled: {
    opacity: 0.7,
  },
  cancelBtnText: {
    color: Brand.danger,
    fontWeight: '700',
    fontSize: 15,
  },
  supportNote: {
    backgroundColor: Brand.white,
    borderRadius: 14,
    padding: Spacing.three,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  supportNoteText: {
    fontSize: 13,
    color: Brand.muted,
    lineHeight: 20,
    textAlign: 'center',
  },
  pendingBanner: {
    backgroundColor: '#FFF6E8',
    borderRadius: 14,
    padding: Spacing.three,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  pendingBannerText: {
    color: Brand.ink,
    fontWeight: '700',
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 20,
  },
  paidBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Brand.primary,
    borderRadius: 14,
    padding: Spacing.three,
  },
  paidBannerText: {
    color: Brand.white,
    fontWeight: '700',
    fontSize: 14,
  },
  heroCard: {
    backgroundColor: Brand.white,
    borderRadius: 24,
    padding: Spacing.four,
    gap: Spacing.three,
    borderWidth: 1,
    borderColor: Brand.border,
    ...CardShadow,
    shadowOpacity: 0.08,
  },
  heroTop: {
    flexDirection: 'row',
    gap: Spacing.three,
    alignItems: 'flex-start',
  },
  heroIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Brand.cream,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Brand.border,
  },
  heroBody: {
    flex: 1,
    gap: 4,
  },
  heroLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: Brand.ink,
    lineHeight: 28,
    letterSpacing: -0.3,
  },
  heroSchedule: {
    fontSize: 14,
    fontWeight: '600',
    color: Brand.charcoal,
    lineHeight: 20,
    marginTop: 4,
  },
  heroMeta: {
    gap: Spacing.three,
    paddingTop: Spacing.two,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Brand.border,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  heroTotal: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Brand.cream,
    borderRadius: 14,
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
  },
  heroTotalLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Brand.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  noticeBanner: {
    flexDirection: 'row',
    gap: Spacing.three,
    backgroundColor: Brand.white,
    borderRadius: 20,
    padding: Spacing.four,
    borderWidth: 1,
    borderColor: Brand.border,
    ...CardShadow,
  },
  noticeCopy: {
    flex: 1,
    gap: 4,
  },
  noticeTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Brand.ink,
  },
  noticeBody: {
    fontSize: 13,
    lineHeight: 20,
    color: Brand.muted,
  },
  scheduleStack: {
    gap: Spacing.two,
    marginBottom: Spacing.two,
  },
  scheduleChip: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    backgroundColor: Brand.cream,
    borderRadius: 16,
    padding: Spacing.three,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  scheduleChipIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Brand.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Brand.border,
  },
  scheduleChipCopy: {
    flex: 1,
    gap: 2,
  },
  scheduleChipLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  scheduleChipValue: {
    fontSize: 14,
    fontWeight: '700',
    color: Brand.ink,
    lineHeight: 20,
  },
  infoList: {
    gap: Spacing.two,
  },
  infoTile: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
    backgroundColor: Brand.cream,
    borderRadius: 16,
    padding: Spacing.three,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  infoIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Brand.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Brand.border,
  },
  infoCopy: {
    flex: 1,
    gap: 2,
  },
  infoLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  infoValue: {
    fontSize: 15,
    fontWeight: '700',
    color: Brand.ink,
    lineHeight: 20,
  },
  infoSub: {
    fontSize: 12,
    color: Brand.muted,
    lineHeight: 18,
  },
  addonList: {
    gap: Spacing.two,
  },
  addonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    backgroundColor: Brand.cream,
    borderRadius: 16,
    padding: Spacing.three,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  addonIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Brand.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addonBody: {
    flex: 1,
    gap: 2,
  },
  addonName: {
    fontSize: 15,
    fontWeight: '700',
    color: Brand.ink,
  },
  addonMeta: {
    fontSize: 13,
    color: Brand.muted,
    fontWeight: '600',
  },
  summaryLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  summaryLineLabel: {
    fontSize: 14,
    color: Brand.charcoal,
    fontWeight: '600',
  },
  summaryLineValue: {
    fontSize: 14,
    fontWeight: '700',
    color: Brand.ink,
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.two,
    paddingTop: Spacing.three,
    borderTopWidth: 1,
    borderTopColor: Brand.border,
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: '700',
    color: Brand.ink,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    backgroundColor: '#ECFDF3',
    borderRadius: 16,
    padding: Spacing.three,
    borderWidth: 1,
    borderColor: '#C8E6C9',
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
    borderRadius: 16,
    padding: Spacing.three,
    borderWidth: 1,
    borderColor: '#FECACA',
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
    ...CardShadow,
    shadowOpacity: 0.12,
  },
  footerInner: {
    gap: Spacing.two,
  },
  footerAmountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  footerPriceCol: {
    gap: 2,
  },
  footerLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Brand.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  payBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Brand.primary,
    paddingHorizontal: Spacing.four,
    paddingVertical: 16,
    borderRadius: 16,
    width: '100%',
  },
  payBtnDisabled: {
    opacity: 0.75,
  },
  payBtnText: {
    color: Brand.white,
    fontWeight: '700',
    fontSize: 15,
  },
});
