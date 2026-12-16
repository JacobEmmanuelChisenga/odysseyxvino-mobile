import { StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/components/ui/app-icon';
import { Brand } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import type { Order } from '@/services/api/types';

type TimelineStep = {
  key: string;
  label: string;
  state: 'done' | 'current' | 'upcoming';
};

function buildTimeline(order: Order): TimelineStep[] {
  const paymentPaid = order.payment_status === 'paid';
  const status = order.order_status;
  const deliveryStatus = order.delivery?.status;

  const placed = true;
  const paid = paymentPaid;
  const preparing = paid && ['confirmed', 'processing', 'packed'].includes(status);
  const outForDelivery =
    deliveryStatus === 'in_transit' ||
    deliveryStatus === 'picked_up' ||
    status === 'dispatched';
  const delivered = status === 'delivered' || deliveryStatus === 'delivered';

  const steps: TimelineStep[] = [
    { key: 'placed', label: 'Order placed', state: placed ? 'done' : 'upcoming' },
    { key: 'paid', label: 'Payment confirmed', state: paid ? 'done' : placed ? 'current' : 'upcoming' },
    {
      key: 'preparing',
      label: 'Order being prepared',
      state: delivered || outForDelivery ? 'done' : preparing ? 'current' : paid ? 'current' : 'upcoming',
    },
    {
      key: 'delivery',
      label: 'Out for delivery',
      state: delivered ? 'done' : outForDelivery ? 'current' : 'upcoming',
    },
    { key: 'delivered', label: 'Delivered', state: delivered ? 'done' : 'upcoming' },
  ];

  if (status === 'cancelled') {
    return [
      { key: 'placed', label: 'Order placed', state: 'done' },
      { key: 'cancelled', label: 'Order cancelled', state: 'current' },
    ];
  }

  return steps;
}

export function OrderTimeline({ order }: { order: Order }) {
  const steps = buildTimeline(order);

  return (
    <View style={styles.wrap}>
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1;
        return (
          <View key={step.key} style={styles.row}>
            <View style={styles.markerCol}>
              <View
                style={[
                  styles.marker,
                  step.state === 'done' && styles.markerDone,
                  step.state === 'current' && styles.markerCurrent,
                  step.state === 'upcoming' && styles.markerUpcoming,
                ]}
              >
                {step.state === 'done' ? (
                  <AppIcon name="checkmark" size={12} color={Brand.white} />
                ) : step.state === 'current' ? (
                  <AppIcon name="circle-filled" size={10} color={Brand.white} />
                ) : (
                  <AppIcon name="circle" size={10} color={Brand.muted} />
                )}
              </View>
              {!isLast ? <View style={[styles.connector, step.state === 'done' && styles.connectorDone]} /> : null}
            </View>
            <Text
              style={[
                styles.label,
                step.state === 'done' && styles.labelDone,
                step.state === 'current' && styles.labelCurrent,
              ]}
            >
              {step.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 0 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two, marginBottom: Spacing.two },
  markerCol: { alignItems: 'center', width: 28 },
  marker: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Brand.white,
    borderWidth: 2,
    borderColor: Brand.border,
  },
  markerDone: { backgroundColor: Brand.success, borderColor: Brand.success },
  markerCurrent: { backgroundColor: Brand.primary, borderColor: Brand.primary },
  markerUpcoming: { backgroundColor: Brand.white, borderColor: Brand.border },
  connector: {
    width: 2,
    flex: 1,
    minHeight: 24,
    backgroundColor: Brand.border,
    marginTop: 2,
  },
  connectorDone: { backgroundColor: Brand.success },
  label: { flex: 1, fontSize: 15, color: Brand.muted, paddingTop: 2 },
  labelDone: { color: Brand.ink, fontWeight: '600' },
  labelCurrent: { color: Brand.primary, fontWeight: '700' },
});
