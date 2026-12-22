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

import { CategoryCircle } from '@/components/home/category-circle';
import { HomeSectionHeader } from '@/components/home/home-section-header';
import { ExperienceBookingCard } from '@/components/orders/experience-booking-card';
import { OrderCard } from '@/components/orders/order-card';
import { AppIcon } from '@/components/ui/app-icon';
import { Brand } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { usePollWhileFocused } from '@/hooks/use-poll-while-focused';
import { href } from '@/lib/href';
import { experienceBookingRoute, orderRoute, toExperiences } from '@/lib/routes';
import { experiencesApi, ordersApi } from '@/services/api';
import type { ExperienceBooking, Order } from '@/services/api/types';

const FILTERS = [
  { label: 'All', value: 'all', letter: 'A' },
  { label: 'Wine', value: 'wine', letter: 'W' },
  { label: 'Experiences', value: 'experiences', letter: 'E' },
] as const;

type FilterValue = (typeof FILTERS)[number]['value'];

export default function OrdersScreen() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [bookings, setBookings] = useState<ExperienceBooking[]>([]);
  const [filter, setFilter] = useState<FilterValue>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (isRefresh = false, quiet = false) => {
    if (!quiet) setError(null);
    if (!isRefresh && !quiet) setLoading(true);
    try {
      const [ordersRes, bookingsRes] = await Promise.all([
        ordersApi.list(),
        experiencesApi.listBookings(),
      ]);
      setOrders(ordersRes.data ?? []);
      setBookings(bookingsRes.data ?? []);
    } catch {
      if (!quiet) {
        setError('Could not load orders. Sign in and ensure the API is running.');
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

  usePollWhileFocused(
    useCallback(() => {
      void load(false, true);
    }, [load]),
  );

  const activeOrders = orders.filter((o) => !['delivered', 'cancelled'].includes(o.order_status));
  const pastOrders = orders.filter((o) => ['delivered', 'cancelled'].includes(o.order_status));

  const activeBookings = bookings.filter((b) => !['completed', 'cancelled'].includes(b.status));
  const pastBookings = bookings.filter((b) => ['completed', 'cancelled'].includes(b.status));

  const showWine = filter === 'all' || filter === 'wine';
  const showExperiences = filter === 'all' || filter === 'experiences';

  const totalCount =
    (showWine ? orders.length : 0) + (showExperiences ? bookings.length : 0);

  const isEmpty = totalCount === 0;

  const listHeader = (
    <View style={styles.listHeader}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {FILTERS.map((f) => (
          <CategoryCircle
            key={f.value}
            label={f.label}
            fallbackLetter={f.letter}
            active={filter === f.value}
            onPress={() => setFilter(f.value)}
          />
        ))}
      </ScrollView>

      <View style={styles.resultsRow}>
        <Text style={styles.resultsTitle}>
          {FILTERS.find((f) => f.value === filter)?.label ?? 'All'}
        </Text>
        <Text style={styles.resultsCount}>{totalCount} total</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.pageHeader}>
        <Text style={styles.title}>Orders</Text>
        <Text style={styles.subtitle}>Track wine deliveries and experience bookings</Text>
      </View>

      {loading && isEmpty ? (
        <ActivityIndicator color={Brand.primary} style={styles.loader} />
      ) : (
        <ScrollView
          contentContainerStyle={styles.list}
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
          {listHeader}

          {isEmpty ? (
            <View style={styles.emptyWrap}>
              <View style={styles.emptyIcon}>
                <AppIcon name="box" size={32} color={Brand.muted} />
              </View>
              <Text style={styles.emptyTitle}>No orders yet</Text>
              <Text style={styles.emptyText}>{error ?? 'Your wine and experience orders will appear here.'}</Text>
              <View style={styles.emptyActions}>
                <Pressable style={styles.emptyBtn} onPress={() => router.push(href('/(tabs)/shop'))}>
                  <Text style={styles.emptyBtnText}>Browse wines</Text>
                </Pressable>
                <Pressable
                  style={[styles.emptyBtn, styles.emptyBtnAlt]}
                  onPress={() => router.push(toExperiences())}
                >
                  <Text style={[styles.emptyBtnText, styles.emptyBtnTextAlt]}>View experiences</Text>
                </Pressable>
              </View>
            </View>
          ) : null}

          {showWine && activeOrders.length > 0 ? (
            <View style={styles.section}>
              <HomeSectionHeader title="Active deliveries" subtitle="Wine orders in progress" />
              {activeOrders.map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  onPress={() => router.push(orderRoute(order.id))}
                />
              ))}
            </View>
          ) : null}

          {showExperiences && activeBookings.length > 0 ? (
            <View style={styles.section}>
              <HomeSectionHeader title="Upcoming experiences" subtitle="Confirmed bookings" />
              {activeBookings.map((booking) => (
                <ExperienceBookingCard
                  key={booking.id}
                  booking={booking}
                  onPress={() => router.push(experienceBookingRoute(booking.id))}
                />
              ))}
            </View>
          ) : null}

          {showWine && pastOrders.length > 0 ? (
            <View style={styles.section}>
              <HomeSectionHeader title="Past wine orders" />
              {pastOrders.map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  onPress={() => router.push(orderRoute(order.id))}
                />
              ))}
            </View>
          ) : null}

          {showExperiences && pastBookings.length > 0 ? (
            <View style={styles.section}>
              <HomeSectionHeader title="Past experiences" />
              {pastBookings.map((booking) => (
                <ExperienceBookingCard
                  key={booking.id}
                  booking={booking}
                  onPress={() => router.push(experienceBookingRoute(booking.id))}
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
  pageHeader: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.one,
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
  list: {
    paddingHorizontal: Spacing.four,
    paddingBottom: 110,
  },
  listHeader: {
    marginBottom: Spacing.two,
  },
  filterRow: {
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
  section: {
    marginBottom: Spacing.three,
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: Spacing.four,
    paddingHorizontal: Spacing.two,
    marginBottom: Spacing.three,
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
  emptyActions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  emptyBtn: {
    backgroundColor: Brand.primary,
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
    borderRadius: 999,
  },
  emptyBtnAlt: {
    backgroundColor: Brand.white,
    borderWidth: 1,
    borderColor: Brand.primary,
  },
  emptyBtnText: {
    color: Brand.white,
    fontWeight: '700',
    fontSize: 14,
  },
  emptyBtnTextAlt: {
    color: Brand.primary,
  },
});
