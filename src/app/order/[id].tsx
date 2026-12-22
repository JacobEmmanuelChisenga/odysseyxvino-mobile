import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { TextInput } from 'react-native';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { OrderStatusBadge } from '@/components/orders/order-status-badge';
import { MobileMoneyMethodPicker } from '@/components/payments/mobile-money-method-picker';
import { OrderTimeline } from '@/components/ui/order-timeline';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Brand, Money } from '@/components/ui/forms';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { usePollWhileFocused } from '@/hooks/use-poll-while-focused';
import { createIdempotencyKey } from '@/lib/idempotency';
import { completeMobileMoneyCollection } from '@/lib/mobile-money-payment';
import { mobileMoneyPhoneLabel, type MobileMoneyPaymentMethod } from '@/lib/mobile-money-methods';
import { ordersApi, paymentsApi, unwrapResource } from '@/services/api';
import { ApiError, type Order } from '@/services/api/types';

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<MobileMoneyPaymentMethod>('mtn_momo');
  const [payPhone, setPayPhone] = useState(user?.phone ?? '');
  const [refreshing, setRefreshing] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const loadOrder = useCallback(async (quiet = false) => {
    if (!id) return;
    if (!quiet) setError(null);
    try {
      const result = await ordersApi.show(Number(id));
      setOrder(unwrapResource(result));
    } catch (e) {
      if (!quiet) {
        setOrder(null);
        setError(e instanceof ApiError ? e.firstError() : 'Order not found');
      }
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      void loadOrder();
    }, [loadOrder]),
  );

  usePollWhileFocused(
    useCallback(() => {
      void loadOrder(true);
    }, [loadOrder]),
  );

  useEffect(() => {
    if (user?.phone) {
      setPayPhone(user.phone);
    }
  }, [user?.phone]);

  if (!id) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScreenHeader title="Track order" onBack={() => router.replace('/(tabs)/orders')} />
        <Text style={{ padding: 24 }}>Invalid order link.</Text>
      </SafeAreaView>
    );
  }

  if (!order && !error) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScreenHeader title="Track order" onBack={() => router.back()} />
        <ActivityIndicator style={{ marginTop: 40 }} color={Brand.primary} />
      </SafeAreaView>
    );
  }

  if (!order) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScreenHeader title="Track order" onBack={() => router.replace('/(tabs)/orders')} />
        <Text style={{ padding: 24 }}>{error}</Text>
      </SafeAreaView>
    );
  }

  const isPaid = order.payment_status === 'paid';
  const isRefunded = order.payment_status === 'refunded';
  const isDelivered = order.order_status === 'delivered';
  const isCancelled = order.order_status === 'cancelled';
  const canCancel = order.can_cancel === true;
  const needsPayment =
    !isCancelled && !isPaid && order.payment_status === 'pending' && order.total_amount > 0;
  const footerPad = Math.max(insets.bottom, Spacing.two) + (needsPayment ? 120 : canCancel ? 56 : 0);

  function confirmCancelOrder() {
    const paidCopy = isPaid
      ? 'Your order will be cancelled and your mobile money payment refunded to the number you paid with.'
      : 'Your order will be cancelled and stock will be released. You have not paid yet.';
    Alert.alert(
      'Cancel this order?',
      paidCopy,
      [
        { text: 'Keep order', style: 'cancel' },
        {
          text: 'Cancel order',
          style: 'destructive',
          onPress: () => {
            void cancelOrder();
          },
        },
      ],
    );
  }

  async function cancelOrder() {
    if (!order) return;
    setCancelling(true);
    setError(null);
    setInfo(null);
    try {
      const result = await ordersApi.cancel(order.id);
      setOrder(unwrapResource(result.order));
      setInfo(result.message ?? 'Order cancelled.');
    } catch (e) {
      setError(e instanceof ApiError ? e.firstError() : 'Could not cancel order');
    } finally {
      setCancelling(false);
    }
  }

  async function payWithMomo() {
    if (!order) return;
    const phone = payPhone.trim();
    if (!phone) {
      setError(`Enter your ${mobileMoneyPhoneLabel(paymentMethod).toLowerCase()} to pay.`);
      return;
    }
    setPaying(true);
    setError(null);
    setInfo(null);
    try {
      const requested = await paymentsApi.request({
        phone,
        amount: order.total_amount,
        order_id: order.id,
        payment_method: paymentMethod,
        idempotency_key: createIdempotencyKey(`pay_${order.id}`),
      });
      const result = await completeMobileMoneyCollection(requested.payment);
      await loadOrder();
      if (result.outcome === 'successful') {
        setInfo('Payment confirmed.');
      } else if (result.outcome === 'pending') {
        setInfo(result.message);
      } else {
        setError('Mobile money payment was not completed. Try again.');
      }
    } catch (e) {
      setError(e instanceof ApiError ? e.firstError() : 'Payment failed');
    } finally {
      setPaying(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="Track order"
        subtitle={order.order_number}
        onBack={() => router.back()}
        right={
          <Pressable
            onPress={async () => {
              setRefreshing(true);
              await loadOrder();
              setRefreshing(false);
            }}
            hitSlop={8}
          >
            <Text style={styles.refreshLink}>{refreshing ? 'Refreshing…' : 'Refresh'}</Text>
          </Pressable>
        }
      />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: needsPayment ? footerPad + 88 : Spacing.four },
        ]}
      >
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
        {info ? <Text style={styles.infoText}>{info}</Text> : null}
        {isRefunded ? (
          <View style={styles.cancelBanner}>
            <Text style={styles.cancelBannerText}>This order was cancelled and refunded.</Text>
          </View>
        ) : isPaid && !isDelivered ? (
          <View style={styles.statusBanner}>
            <Text style={styles.statusBannerText}>Payment received — preparing your delivery</Text>
          </View>
        ) : isCancelled ? (
          <View style={styles.cancelBanner}>
            <Text style={styles.cancelBannerText}>This order was cancelled.</Text>
          </View>
        ) : needsPayment ? (
          <View style={styles.pendingBanner}>
            <Text style={styles.pendingBannerText}>Payment pending — complete mobile money to confirm</Text>
          </View>
        ) : null}

        {canCancel && !isRefunded ? (
          <Pressable
            style={[styles.cancelBtn, cancelling && styles.cancelBtnDisabled]}
            onPress={confirmCancelOrder}
            disabled={cancelling}
          >
            {cancelling ? (
              <ActivityIndicator color={Brand.danger} />
            ) : (
              <Text style={styles.cancelBtnText}>Cancel order</Text>
            )}
          </Pressable>
        ) : null}

        <View style={styles.titleRow}>
          <Text style={styles.heading}>Your order</Text>
          <OrderStatusBadge status={order.order_status} />
        </View>
        <Text style={styles.number}>{order.order_number}</Text>

        <View style={styles.block}>
          <Text style={styles.label}>Tracking</Text>
          <OrderTimeline order={order} />
        </View>

        <View style={styles.deliveryCard}>
          <Text style={styles.deliveryLabel}>Delivery to</Text>
          <Text style={styles.deliveryValue}>{order.delivery_address}</Text>
          {order.delivery?.delivery_notes ? (
            <Text style={styles.deliveryNote}>Note: {order.delivery.delivery_notes}</Text>
          ) : null}
          {order.delivery_time_slot?.label ? (
            <Text style={styles.estimated}>
              {order.delivery_date ? `${order.delivery_date} · ` : ''}
              {order.delivery_time_slot.label}
            </Text>
          ) : null}
        </View>

        <View style={styles.block}>
          <Text style={styles.label}>Items</Text>
          {(order.items ?? []).map((item) => (
            <Text key={item.id} style={styles.item}>
              {item.variant?.wine?.name ?? 'Item'} × {item.quantity} — {order.currency}{' '}
              {Number(item.subtotal).toFixed(2)}
            </Text>
          ))}
        </View>

        <View style={styles.totals}>
          <Row label="Subtotal" amount={order.subtotal} currency={order.currency} />
          <Row label="Discount" amount={order.discount} currency={order.currency} />
          <Row label="Delivery" amount={order.delivery_fee} currency={order.currency} />
          <Row label="VAT" amount={order.vat_amount} currency={order.currency} />
          <View style={styles.totalLine}>
            <Text style={styles.totalLabel}>Total</Text>
            <Money amount={order.total_amount} currency={order.currency} />
          </View>
        </View>
      </ScrollView>
      {needsPayment ? (
        <View style={[styles.payBar, { paddingBottom: footerPad }]}>
          <MobileMoneyMethodPicker value={paymentMethod} onChange={setPaymentMethod} />
          <TextInput
            value={payPhone}
            onChangeText={setPayPhone}
            keyboardType="phone-pad"
            placeholder="0971234567"
            style={styles.payPhone}
            placeholderTextColor={Brand.muted}
          />
          <Pressable
            style={[styles.payBtn, paying && styles.payBtnDisabled]}
            onPress={payWithMomo}
            disabled={paying}
          >
            {paying ? (
              <ActivityIndicator color={Brand.white} />
            ) : (
              <Text style={styles.payBtnText}>
                Pay with mobile money · {order.currency} {Number(order.total_amount).toFixed(2)}
              </Text>
            )}
          </Pressable>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

function Row({ label, amount, currency }: { label: string; amount: number; currency: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.item}>{label}</Text>
      <Text style={styles.item}>
        {currency} {Number(amount).toFixed(2)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Brand.cream },
  content: { padding: Spacing.four, paddingBottom: 60 },
  statusBanner: {
    backgroundColor: Brand.primary,
    borderRadius: 12,
    padding: Spacing.three,
    marginBottom: Spacing.three,
  },
  statusBannerText: { color: Brand.white, fontWeight: '700', textAlign: 'center' },
  pendingBanner: {
    backgroundColor: '#FFF6E8',
    borderRadius: 12,
    padding: Spacing.three,
    marginBottom: Spacing.three,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  pendingBannerText: { color: Brand.ink, fontWeight: '700', textAlign: 'center', fontSize: 14 },
  cancelBanner: {
    backgroundColor: '#FDECEA',
    borderRadius: 12,
    padding: Spacing.three,
    marginBottom: Spacing.three,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  cancelBannerText: { color: Brand.danger, fontWeight: '700', textAlign: 'center', fontSize: 14 },
  cancelBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Brand.danger,
    paddingVertical: 14,
    marginBottom: Spacing.three,
    backgroundColor: Brand.white,
  },
  cancelBtnDisabled: { opacity: 0.7 },
  cancelBtnText: { color: Brand.danger, fontWeight: '700', fontSize: 15 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  refreshLink: { fontSize: 14, fontWeight: '700', color: Brand.primary },
  heading: { fontSize: 14, fontWeight: '600', color: Brand.muted, textTransform: 'uppercase' },
  number: { fontSize: 22, fontWeight: '700', color: Brand.ink, marginBottom: Spacing.three },
  block: { marginTop: Spacing.two, gap: 6 },
  label: { fontWeight: '700', color: Brand.primary, marginBottom: Spacing.one, fontSize: 16 },
  deliveryCard: {
    backgroundColor: Brand.white,
    borderRadius: 16,
    padding: Spacing.three,
    borderWidth: 1,
    borderColor: Brand.border,
    marginTop: Spacing.three,
    marginBottom: Spacing.two,
  },
  deliveryLabel: { fontSize: 12, color: Brand.muted, fontWeight: '600' },
  deliveryValue: { fontSize: 15, color: Brand.ink, marginTop: 4 },
  deliveryNote: { fontSize: 13, color: Brand.muted, marginTop: 6 },
  estimated: { fontSize: 14, color: Brand.primary, fontWeight: '600', marginTop: Spacing.two },
  item: { color: Brand.ink, lineHeight: 22 },
  totals: { marginTop: Spacing.four, gap: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  totalLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.two,
    paddingTop: Spacing.two,
    borderTopWidth: 1,
    borderTopColor: Brand.border,
  },
  totalLabel: { fontWeight: '700', fontSize: 16 },
  errorText: { color: Brand.danger, marginBottom: Spacing.two },
  infoText: { color: Brand.primary, marginBottom: Spacing.two, fontWeight: '600' },
  payBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    backgroundColor: Brand.cream,
    borderTopWidth: 1,
    borderTopColor: Brand.border,
  },
  payBtn: {
    backgroundColor: Brand.primary,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  payBtnDisabled: { opacity: 0.7 },
  payBtnText: { color: Brand.white, fontWeight: '700', fontSize: 16 },
  payPhone: {
    backgroundColor: Brand.white,
    borderWidth: 1,
    borderColor: Brand.border,
    borderRadius: 14,
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
    fontSize: 15,
    color: Brand.ink,
    marginBottom: Spacing.two,
  },
});