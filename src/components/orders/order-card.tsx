import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/components/ui/app-icon';
import { Money } from '@/components/ui/forms';
import { Brand, CardShadow } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import type { Order } from '@/services/api/types';

import { OrderStatusBadge } from '@/components/orders/order-status-badge';

function formatDate(value?: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

function itemSummary(order: Order): string {
  const items = order.items ?? [];
  if (items.length === 0) return 'Wine order';

  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const first = items[0]?.variant?.wine?.name;
  if (!first) return `${count} item${count === 1 ? '' : 's'}`;
  if (count <= 1) return first;
  return `${first} + ${count - 1} more`;
}

export function OrderCard({
  order,
  onPress,
}: {
  order: Order;
  onPress: () => void;
}) {
  const isActive = !['delivered', 'cancelled'].includes(order.order_status);
  const date = formatDate(order.created_at);

  return (
    <Pressable onPress={onPress} style={styles.card}>
      <View style={styles.row}>
        <View style={styles.iconWrap}>
          <AppIcon name="wine" size={22} color={Brand.primary} />
        </View>
        <View style={styles.body}>
          <View style={styles.titleRow}>
            <Text style={styles.number}>{order.order_number}</Text>
            <Money amount={order.total_amount} currency={order.currency} />
          </View>
          <Text style={styles.summary} numberOfLines={1}>{itemSummary(order)}</Text>
          <View style={styles.metaRow}>
            <OrderStatusBadge status={order.order_status} />
            {date ? <Text style={styles.date}>{date}</Text> : null}
          </View>
        </View>
        <AppIcon name="chevron-right" size={18} color={Brand.muted} />
      </View>
      {isActive ? (
        <View style={styles.trackRow}>
          <AppIcon name="box" size={14} color={Brand.primary} />
          <Text style={styles.trackText}>Track order</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Brand.white,
    borderRadius: 20,
    padding: Spacing.three,
    marginBottom: Spacing.two,
    gap: Spacing.two,
    ...CardShadow,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Brand.creamDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    gap: 4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  number: {
    fontSize: 16,
    fontWeight: '700',
    color: Brand.ink,
    flex: 1,
  },
  summary: {
    fontSize: 14,
    color: Brand.muted,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginTop: 2,
  },
  date: {
    fontSize: 12,
    color: Brand.muted,
    fontWeight: '600',
  },
  trackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: Spacing.one,
    borderTopWidth: 1,
    borderTopColor: Brand.border,
  },
  trackText: {
    fontSize: 14,
    fontWeight: '700',
    color: Brand.primary,
  },
});
