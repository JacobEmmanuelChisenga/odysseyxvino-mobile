import { StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/components/ui/app-icon';
import { Brand, CardShadow } from '@/constants/brand';
import { Spacing } from '@/constants/theme';

const STEPS = ['Delivery', 'Payment', 'Confirm'] as const;

export type CheckoutStep = 'delivery' | 'payment' | 'confirm';

export function CheckoutStepHeader({ step }: { step: CheckoutStep }) {
  const index = step === 'delivery' ? 0 : step === 'payment' ? 1 : 2;

  return (
    <View style={styles.wrap}>
      <View style={styles.track}>
        <View style={styles.trackBase} />
        <View style={[styles.trackFill, { width: `${(index / (STEPS.length - 1)) * 100}%` }]} />
      </View>
      <View style={styles.row}>
        {STEPS.map((label, i) => {
          const done = i < index;
          const active = i === index;
          return (
            <View key={label} style={styles.step}>
              <View style={[styles.dot, done && styles.dotDone, active && styles.dotActive]}>
                {done ? (
                  <AppIcon name="checkmark" size={14} color={Brand.white} />
                ) : (
                  <Text style={[styles.dotText, (active || done) && styles.dotTextActive]}>
                    {i + 1}
                  </Text>
                )}
              </View>
              <Text style={[styles.label, active && styles.labelActive, done && styles.labelDone]}>
                {label}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: Spacing.four,
    backgroundColor: Brand.white,
    borderRadius: 22,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.three,
    ...CardShadow,
  },
  track: {
    position: 'absolute',
    top: 16 + 15,
    left: '22%',
    right: '22%',
    height: 3,
    justifyContent: 'center',
  },
  trackBase: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Brand.border,
    borderRadius: 2,
  },
  trackFill: {
    height: 3,
    backgroundColor: Brand.primary,
    borderRadius: 2,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  step: {
    alignItems: 'center',
    flex: 1,
    zIndex: 1,
  },
  dot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: Brand.border,
    backgroundColor: Brand.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  dotActive: {
    borderColor: Brand.primary,
    backgroundColor: Brand.primary,
  },
  dotDone: {
    borderColor: Brand.primary,
    backgroundColor: Brand.primary,
  },
  dotText: {
    fontWeight: '700',
    color: Brand.muted,
    fontSize: 13,
  },
  dotTextActive: {
    color: Brand.white,
  },
  label: {
    fontSize: 12,
    color: Brand.muted,
    fontWeight: '600',
  },
  labelActive: {
    color: Brand.primary,
    fontWeight: '700',
  },
  labelDone: {
    color: Brand.charcoal,
  },
});
