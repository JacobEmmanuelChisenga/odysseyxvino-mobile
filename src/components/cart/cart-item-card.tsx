import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/components/ui/app-icon';
import { Money } from '@/components/ui/forms';
import { RemoteImage } from '@/components/ui/remote-image';
import { Brand, CardShadow } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { storageUrl } from '@/lib/media';
import type { CartItem } from '@/services/api/types';

export function CartItemCard({
  item,
  busy,
  onIncrement,
  onDecrement,
  onPress,
}: {
  item: CartItem;
  busy?: boolean;
  onIncrement: () => void;
  onDecrement: () => void;
  onPress?: () => void;
}) {
  const wine = item.variant?.wine;
  const volume = item.variant?.volume_ml;
  const meta = [volume ? `${volume}ml` : null].filter(Boolean).join(' · ');

  return (
    <View style={styles.card}>
      <Pressable onPress={onPress} style={styles.main}>
        <View style={styles.thumbWrap}>
          <RemoteImage
            uri={storageUrl(wine?.image_path)}
            style={styles.thumb}
            contentFit="contain"
          />
        </View>
        <View style={styles.body}>
          <Text style={styles.name} numberOfLines={2}>{wine?.name ?? 'Wine'}</Text>
          {meta ? <Text style={styles.meta}>{meta}</Text> : null}
          <Money amount={item.unit_price} currency={item.currency} />
        </View>
      </Pressable>
      <View style={styles.stepper}>
        <Pressable
          onPress={onDecrement}
          disabled={busy}
          style={[styles.stepBtn, styles.stepMinus]}
          hitSlop={6}
        >
          <AppIcon name="minus" size={14} color={Brand.primary} />
        </Pressable>
        {busy ? (
          <ActivityIndicator size="small" color={Brand.primary} style={styles.qtyBusy} />
        ) : (
          <Text style={styles.qty}>{item.quantity}</Text>
        )}
        <Pressable
          onPress={onIncrement}
          disabled={busy}
          style={[styles.stepBtn, styles.stepPlus]}
          hitSlop={6}
        >
          <AppIcon name="plus" size={14} color={Brand.white} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    backgroundColor: Brand.white,
    borderRadius: 22,
    padding: Spacing.three,
    marginBottom: Spacing.two,
    ...CardShadow,
  },
  main: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minWidth: 0,
  },
  thumbWrap: {
    width: 72,
    height: 92,
    borderRadius: 16,
    backgroundColor: Brand.creamDark,
    padding: 8,
  },
  thumb: {
    flex: 1,
    borderRadius: 10,
  },
  body: {
    flex: 1,
    gap: 4,
    minWidth: 0,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: Brand.ink,
    letterSpacing: -0.2,
    lineHeight: 21,
  },
  meta: {
    fontSize: 12,
    fontWeight: '600',
    color: Brand.muted,
  },
  stepper: {
    alignItems: 'center',
    gap: 8,
  },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepMinus: {
    backgroundColor: Brand.creamDark,
  },
  stepPlus: {
    backgroundColor: Brand.primary,
  },
  qty: {
    fontSize: 15,
    fontWeight: '700',
    color: Brand.ink,
    minWidth: 18,
    textAlign: 'center',
  },
  qtyBusy: {
    minWidth: 18,
  },
});
