import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Brand, CardShadow } from '@/constants/brand';
import { Spacing } from '@/constants/theme';

export function ExperienceDetailSection({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      <View style={styles.body}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.two,
  },
  header: {
    gap: 2,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: Brand.ink,
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: 13,
    color: Brand.muted,
    fontWeight: '600',
  },
  body: {
    backgroundColor: Brand.white,
    borderRadius: 20,
    padding: Spacing.three,
    gap: Spacing.two,
    borderWidth: 1,
    borderColor: Brand.border,
    ...CardShadow,
    shadowOpacity: 0.06,
  },
});
