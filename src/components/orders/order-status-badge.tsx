import { StyleSheet, Text, View } from 'react-native';

import { Brand } from '@/constants/brand';

type Tone = 'active' | 'success' | 'muted' | 'warning';

function toneForStatus(status: string): Tone {
  if (status === 'delivered' || status === 'completed' || status === 'confirmed' || status === 'paid') {
    return 'success';
  }
  if (status === 'cancelled') return 'muted';
  if (
    status === 'pending' ||
    status === 'pending_payment' ||
    status === 'awaiting_chef' ||
    status === 'awaiting_assignment'
  ) {
    return 'warning';
  }
  return 'active';
}

function formatStatus(status: string): string {
  return status.replace(/_/g, ' ');
}

const TONE_STYLES: Record<Tone, { bg: string; text: string }> = {
  active: { bg: Brand.primary, text: Brand.white },
  success: { bg: Brand.success, text: Brand.white },
  muted: { bg: Brand.creamDark, text: Brand.muted },
  warning: { bg: Brand.goldLight, text: Brand.charcoal },
};

export function OrderStatusBadge({ status }: { status: string }) {
  const tone = toneForStatus(status);
  const colors = TONE_STYLES[tone];

  return (
    <View style={[styles.badge, { backgroundColor: colors.bg }]}>
      <Text style={[styles.text, { color: colors.text }]}>{formatStatus(status)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
});
