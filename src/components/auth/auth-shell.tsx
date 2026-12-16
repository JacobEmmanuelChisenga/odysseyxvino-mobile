import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { VinoLifeLogo } from '@/components/vinolife-logo';
import { AppIcon, type AppIconName } from '@/components/ui/app-icon';
import { AppTagline, Brand, CardShadow } from '@/constants/brand';
import { Spacing } from '@/constants/theme';

export function AuthAmbient({ children }: { children: ReactNode }) {
  return (
    <View style={styles.ambient}>
      <View style={styles.blobTop} />
      <View style={styles.blobBottom} />
      {children}
    </View>
  );
}

export function AuthHero({
  title,
  subtitle,
  compact,
  showTagline,
}: {
  title: string;
  subtitle?: string;
  compact?: boolean;
  showTagline?: boolean;
}) {
  return (
    <View style={[styles.hero, compact && styles.heroCompact]}>
      <View style={[styles.logoBubble, compact && styles.logoBubbleCompact]}>
        <VinoLifeLogo size={compact ? 52 : 68} />
      </View>
      {showTagline ? <Text style={styles.tagline}>{AppTagline}</Text> : null}
      <Text style={[styles.title, compact && styles.titleCompact]}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

export function AuthFormCard({ children }: { children: ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}

export function AuthFeatureRow({
  items,
}: {
  items: { icon: AppIconName; label: string }[];
}) {
  return (
    <View style={styles.features}>
      {items.map((item) => (
        <View key={item.label} style={styles.featureChip}>
          <View style={styles.featureIcon}>
            <AppIcon name={item.icon} size={16} color={Brand.primary} />
          </View>
          <Text style={styles.featureLabel}>{item.label}</Text>
        </View>
      ))}
    </View>
  );
}

export function AuthStepPills({
  steps,
  activeIndex,
}: {
  steps: string[];
  activeIndex: number;
}) {
  return (
    <View style={styles.pills}>
      {steps.map((label, index) => {
        const active = index === activeIndex;
        const done = index < activeIndex;
        return (
          <View
            key={label}
            style={[styles.pill, active && styles.pillActive, done && styles.pillDone]}
          >
            <Text
              style={[
                styles.pillText,
                active && styles.pillTextActive,
                done && !active && styles.pillTextDone,
              ]}
            >
              {index + 1}. {label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export function AuthFooterLinks({ children }: { children: ReactNode }) {
  return <View style={styles.links}>{children}</View>;
}

const styles = StyleSheet.create({
  ambient: {
    flex: 1,
    backgroundColor: Brand.cream,
    overflow: 'hidden',
  },
  blobTop: {
    position: 'absolute',
    top: -120,
    right: -80,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(155, 1, 29, 0.06)',
  },
  blobBottom: {
    position: 'absolute',
    bottom: -140,
    left: -100,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(10, 10, 10, 0.03)',
  },
  hero: {
    alignItems: 'center',
    marginBottom: Spacing.four,
    gap: Spacing.two,
  },
  heroCompact: {
    marginBottom: Spacing.three,
  },
  logoBubble: {
    width: 104,
    height: 104,
    borderRadius: 32,
    backgroundColor: Brand.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.one,
    borderWidth: 1,
    borderColor: Brand.border,
    ...CardShadow,
  },
  logoBubbleCompact: {
    width: 84,
    height: 84,
    borderRadius: 26,
  },
  tagline: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.primary,
    letterSpacing: 2.2,
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: Brand.ink,
    letterSpacing: -0.8,
    textAlign: 'center',
  },
  titleCompact: {
    fontSize: 26,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: Brand.muted,
    textAlign: 'center',
    maxWidth: 320,
  },
  card: {
    backgroundColor: Brand.white,
    borderRadius: 28,
    padding: Spacing.four,
    marginBottom: Spacing.three,
    borderWidth: 1,
    borderColor: Brand.border,
    ...CardShadow,
  },
  features: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    marginTop: Spacing.two,
  },
  featureChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Brand.white,
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  featureIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(155, 1, 29, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Brand.charcoal,
  },
  pills: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: Spacing.three,
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
  pill: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: Brand.creamDark,
  },
  pillActive: {
    backgroundColor: Brand.primary,
  },
  pillDone: {
    backgroundColor: Brand.creamDark,
    borderWidth: 1,
    borderColor: Brand.primary,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '700',
    color: Brand.muted,
  },
  pillTextActive: {
    color: Brand.white,
  },
  pillTextDone: {
    color: Brand.primary,
  },
  links: {
    alignItems: 'center',
    gap: 6,
    marginTop: Spacing.one,
  },
});
