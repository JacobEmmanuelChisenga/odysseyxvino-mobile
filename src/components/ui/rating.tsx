import { StyleSheet, Text, View } from 'react-native';

import { Brand } from '@/constants/brand';

import { AppIcon } from './app-icon';

export function StarRating({
  rating,
  count,
  size = 14,
}: {
  rating: number | string | null | undefined;
  count?: number;
  size?: number;
}) {
  if (rating == null) return null;

  const numericRating = Number(rating);
  if (!Number.isFinite(numericRating)) return null;

  return (
    <View style={styles.row}>
      <StarRow rating={Math.round(numericRating)} size={size} />
      <Text style={styles.value}>{numericRating.toFixed(1)}</Text>
      {count != null && count > 0 ? (
        <Text style={styles.count}>({count} reviews)</Text>
      ) : null}
    </View>
  );
}

export function StarRow({ rating, size = 14 }: { rating: number; size?: number }) {
  return (
    <View style={styles.starRow}>
      {Array.from({ length: 5 }, (_, i) => (
        <AppIcon
          key={i}
          name={i < rating ? 'star-filled' : 'star'}
          size={size}
          color={Brand.gold}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  starRow: { flexDirection: 'row', gap: 2 },
  value: { fontWeight: '700', color: Brand.ink, fontSize: 14 },
  count: { color: Brand.muted, fontSize: 13 },
});
