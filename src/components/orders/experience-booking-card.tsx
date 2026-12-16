import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/components/ui/app-icon';
import { Money } from '@/components/ui/forms';
import { Brand, CardShadow } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import type { ExperienceBooking } from '@/services/api/types';

import { OrderStatusBadge } from '@/components/orders/order-status-badge';

function formatDate(value?: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatTime(value?: string | null): string | null {
  if (!value) return null;
  const parts = value.split(':');
  if (parts.length < 2) return value;
  const hour = Number(parts[0]);
  const minute = Number(parts[1]);
  const d = new Date();
  d.setHours(hour, minute, 0, 0);
  return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

export function ExperienceBookingCard({
  booking,
  onPress,
}: {
  booking: ExperienceBooking;
  onPress: () => void;
}) {
  const date = formatDate(booking.booking_date ?? booking.created_at);
  const time = formatTime(booking.start_time);
  const needsPayment = booking.payment_status === 'pending' && booking.total > 0;
  const isPaid = booking.payment_status === 'paid';

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
      accessibilityRole="button"
      accessibilityLabel={`${booking.package_name}, ${booking.booking_number}`}
    >
      <View style={styles.mainRow}>
        <View style={styles.iconWrap}>
          <AppIcon name="sparkles" size={24} color={Brand.primary} />
        </View>

        <View style={styles.body}>
          <View style={styles.refRow}>
            <Text style={styles.ref} numberOfLines={1}>
              {booking.booking_number}
            </Text>
            <View style={styles.priceWrap}>
              <Money amount={booking.total} currency={booking.currency} />
            </View>
          </View>

          <Text style={styles.title} numberOfLines={2}>
            {booking.package_name}
          </Text>

          <View style={styles.detailLines}>
            {date || time ? (
              <View style={styles.detailLine}>
                <AppIcon name="calendar" size={15} color={Brand.primary} />
                <Text style={styles.detailText} numberOfLines={1}>
                  {[date, time].filter(Boolean).join(' · ')}
                </Text>
              </View>
            ) : null}
            {booking.guests ? (
              <View style={styles.detailLine}>
                <AppIcon name="person" size={15} color={Brand.muted} />
                <Text style={styles.detailText}>
                  {booking.guests} guest{booking.guests === 1 ? '' : 's'}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        <AppIcon name="chevron-right" size={18} color={Brand.muted} />
      </View>

      <View style={styles.badgeRow}>
        <OrderStatusBadge status={booking.status} />
        {needsPayment ? <OrderStatusBadge status="pending_payment" /> : null}
        {!needsPayment && isPaid ? <OrderStatusBadge status="paid" /> : null}
      </View>

      <View style={styles.footer}>
        {needsPayment ? (
          <>
            <View style={styles.footerIcon}>
              <AppIcon name="phone" size={14} color={Brand.white} />
            </View>
            <Text style={styles.footerCta}>Complete mobile money payment</Text>
            <AppIcon name="chevron-right" size={14} color={Brand.primary} />
          </>
        ) : (
          <>
            <Text style={styles.footerHint}>Tap to view booking details</Text>
            <AppIcon name="chevron-right" size={14} color={Brand.muted} />
          </>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Brand.white,
    borderRadius: 22,
    padding: Spacing.three,
    marginBottom: Spacing.two,
    gap: Spacing.two,
    borderWidth: 1,
    borderColor: Brand.border,
    ...CardShadow,
    shadowOpacity: 0.08,
  },
  cardPressed: {
    backgroundColor: Brand.creamDark,
    transform: [{ scale: 0.995 }],
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: 'rgba(155, 1, 29, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  refRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  ref: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: Brand.muted,
    letterSpacing: 0.2,
    textTransform: 'uppercase',
  },
  priceWrap: {
    flexShrink: 0,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: Brand.ink,
    lineHeight: 23,
    letterSpacing: -0.2,
  },
  detailLines: {
    gap: 6,
    marginTop: 2,
  },
  detailLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: Brand.charcoal,
    lineHeight: 18,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    paddingTop: 2,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: Spacing.two,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Brand.border,
  },
  footerIcon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerCta: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: Brand.primary,
  },
  footerHint: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: Brand.muted,
  },
});