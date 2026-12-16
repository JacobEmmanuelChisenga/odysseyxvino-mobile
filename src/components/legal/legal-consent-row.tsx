import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/components/ui/app-icon';
import { Brand } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { href } from '@/lib/href';

export function LegalConsentRow({
  checked,
  onToggle,
  disabled = false,
}: {
  checked: boolean;
  onToggle: () => void;
  disabled?: boolean;
}) {
  return (
    <View style={[styles.row, disabled && styles.rowDisabled]}>
      <Pressable
        onPress={() => {
          if (!disabled) onToggle();
        }}
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        hitSlop={8}
      >
        <View style={[styles.box, checked && styles.boxChecked]}>
          {checked ? <AppIcon name="checkmark-circle" size={22} color={Brand.primary} /> : null}
        </View>
      </Pressable>
      <Text style={styles.copy}>
        I am 18+ and agree to the{' '}
        <Text
          style={styles.link}
          onPress={() => router.push(href('/legal/terms'))}
          suppressHighlighting
        >
          Terms of Service
        </Text>{' '}
        and{' '}
        <Text
          style={styles.link}
          onPress={() => router.push(href('/legal/privacy'))}
          suppressHighlighting
        >
          Privacy Policy
        </Text>
        .
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: Spacing.three,
    paddingVertical: 4,
  },
  rowDisabled: {
    opacity: 0.6,
  },
  box: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: Brand.border,
    backgroundColor: Brand.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  boxChecked: {
    borderColor: Brand.primary,
    backgroundColor: 'rgba(155, 1, 29, 0.06)',
  },
  copy: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: Brand.ink,
    fontWeight: '500',
  },
  link: {
    color: Brand.primary,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
});