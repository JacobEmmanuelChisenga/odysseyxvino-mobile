import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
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

import { HomeSectionHeader } from '@/components/home/home-section-header';
import { ExperienceBookingCard } from '@/components/orders/experience-booking-card';
import { AppIcon } from '@/components/ui/app-icon';
import { ErrorText } from '@/components/ui/forms';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Brand } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { experienceBookingRoute, toExperiences } from '@/lib/routes';
import { href } from '@/lib/href';
import { experiencesApi } from '@/services/api';
import { ApiError, type ExperienceBooking } from '@/services/api/types';

function splitBookings(bookings: ExperienceBooking[]) {
  const active = bookings.filter((b) => !['completed', 'cancelled'].includes(b.status));
  const past = bookings.filter((b) => ['completed', 'cancelled'].includes(b.status));
  return { active, past };
}

export default function MyExperiencesScreen() {
  const { token } = useAuth();
  const [bookings, setBookings] = useState<ExperienceBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    setError(null);
    if (!token) {
      setBookings([]);
      setError('Sign in to view your experience bookings.');
      setLoading(false);
      setRefreshing(false);
      return;
    }
    if (!isRefresh) setLoading(true);
    try {
      const res = await experiencesApi.listBookings();
      setBookings(res.data ?? []);
    } catch (e) {
      setBookings([]);
      setError(e instanceof ApiError ? e.firstError() : 'Could not load your experience bookings.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load();
    }, [load]),
  );

  const { active: upcoming, past } = splitBookings(bookings);
  const pendingPaymentCount = upcoming.filter(
    (b) => b.payment_status === 'pending' && b.total > 0,
  ).length;

  function openBooking(booking: ExperienceBooking) {
    router.push(experienceBookingRoute(booking.id));
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="My Experiences"
        subtitle={
          token
            ? upcoming.length > 0
              ? `${upcoming.length} upcoming`
              : bookings.length > 0
                ? 'Past bookings'
                : 'Tastings, dinners, and boxes'
            : 'Sign in required'
        }
        onBack={() => router.back()}
      />

      <View style={styles.errorWrap}>
        <ErrorText message={error} />
        {!token ? (
          <Pressable style={styles.signInCta} onPress={() => router.push(href('/(auth)/login'))}>
            <Text style={styles.signInCtaText}>Sign in</Text>
          </Pressable>
        ) : null}
      </View>

      {loading && bookings.length === 0 && token ? (
        <ActivityIndicator color={Brand.primary} style={styles.loader} />
      ) : (
        <ScrollView
          contentContainerStyle={styles.list}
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
          {token && pendingPaymentCount > 0 ? (
            <View style={styles.payBanner}>
              <AppIcon name="phone" size={18} color={Brand.primary} />
              <Text style={styles.payBannerText}>
                {pendingPaymentCount} booking{pendingPaymentCount === 1 ? '' : 's'} need mobile money payment
              </Text>
            </View>
          ) : null}

          {token && bookings.length === 0 && !loading ? (
            <View style={styles.emptyWrap}>
              <View style={styles.emptyIcon}>
                <AppIcon name="sparkles" size={32} color={Brand.muted} />
              </View>
              <Text style={styles.emptyTitle}>No experiences yet</Text>
              <Text style={styles.emptyText}>
                Book a wine tasting, chef dinner, or discovery box to see it here.
              </Text>
              <Pressable style={styles.emptyBtn} onPress={() => router.push(toExperiences())}>
                <Text style={styles.emptyBtnText}>Browse experiences</Text>
              </Pressable>
            </View>
          ) : null}

          {upcoming.length > 0 ? (
            <View style={styles.section}>
              <HomeSectionHeader title="Upcoming experiences" subtitle="Confirmed & pending bookings" />
              {upcoming.map((booking) => (
                <ExperienceBookingCard
                  key={booking.id}
                  booking={booking}
                  onPress={() => openBooking(booking)}
                />
              ))}
            </View>
          ) : token && bookings.length > 0 && past.length > 0 ? (
            <View style={styles.noUpcoming}>
              <Text style={styles.noUpcomingText}>No upcoming bookings — see past experiences below.</Text>
            </View>
          ) : null}

          {past.length > 0 ? (
            <View style={styles.section}>
              <HomeSectionHeader title="Past experiences" />
              {past.map((booking) => (
                <ExperienceBookingCard
                  key={booking.id}
                  booking={booking}
                  onPress={() => openBooking(booking)}
                />
              ))}
            </View>
          ) : null}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Brand.cream },
  errorWrap: { paddingHorizontal: Spacing.four },
  signInCta: {
    alignSelf: 'flex-start',
    marginTop: Spacing.two,
    marginBottom: Spacing.two,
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
  loader: { marginTop: 40 },
  list: {
    paddingHorizontal: Spacing.four,
    paddingBottom: 110,
  },
  section: {
    marginBottom: Spacing.four,
    gap: 2,
  },
  payBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Brand.white,
    borderRadius: 14,
    padding: Spacing.three,
    marginBottom: Spacing.three,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  payBannerText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: Brand.ink,
    lineHeight: 20,
  },
  noUpcoming: {
    marginBottom: Spacing.three,
    padding: Spacing.three,
    backgroundColor: Brand.creamDark,
    borderRadius: 12,
  },
  noUpcomingText: {
    fontSize: 14,
    color: Brand.muted,
    fontWeight: '600',
    textAlign: 'center',
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: Spacing.four,
    paddingHorizontal: Spacing.two,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Brand.creamDark,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.three,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Brand.ink,
    marginBottom: Spacing.one,
  },
  emptyText: {
    fontSize: 14,
    color: Brand.muted,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: Spacing.three,
  },
  emptyBtn: {
    backgroundColor: Brand.primary,
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
    borderRadius: 999,
  },
  emptyBtnText: {
    color: Brand.white,
    fontWeight: '700',
    fontSize: 14,
  },
});