import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Brand } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { mobileMoneyLabel, type MobileMoneyPaymentMethod } from '@/lib/mobile-money-methods';

export function MobileMoneyMethodPicker({
  value,
  onChange,
}: {
  value: MobileMoneyPaymentMethod;
  onChange: (method: MobileMoneyPaymentMethod) => void;
}) {
  return (
    <View style={styles.row}>
      {(['mtn_momo', 'airtel_money'] as const).map((method) => {
        const active = value === method;
        return (
          <Pressable
            key={method}
            onPress={() => onChange(method)}
            style={[styles.chip, active && styles.chipActive]}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
          >
            <Text style={[styles.chipText, active && styles.chipTextActive]}>
              {mobileMoneyLabel(method)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginBottom: Spacing.two,
  },
  chip: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Brand.border,
    backgroundColor: Brand.white,
  },
  chipActive: {
    borderColor: Brand.primary,
    backgroundColor: 'rgba(155, 1, 29, 0.08)',
  },
  chipText: {
    fontSize: 13,
    fontWeight: '700',
    color: Brand.muted,
  },
  chipTextActive: {
    color: Brand.primary,
  },
});