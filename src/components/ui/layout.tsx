import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { RemoteImage } from '@/components/ui/remote-image';
import { Brand, CardShadow } from '@/constants/brand';
import { Spacing } from '@/constants/theme';

export function SectionTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
    </View>
  );
}

export function HeroBanner({
  title,
  subtitle,
  cta,
  onPress,
}: {
  title: string;
  subtitle: string;
  cta: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.hero}>
      <View style={styles.heroOverlay} />
      <Text style={styles.heroTitle}>{title}</Text>
      <Text style={styles.heroSubtitle}>{subtitle}</Text>
      <View style={styles.heroCta}>
        <Text style={styles.heroCtaText}>{cta}</Text>
      </View>
    </Pressable>
  );
}

export function CategoryPill({
  label,
  imageUrl,
  onPress,
  active,
}: {
  label: string;
  imageUrl?: string | null;
  onPress?: () => void;
  active?: boolean;
}) {
  return (
    <Pressable onPress={onPress} style={[styles.pill, active && styles.pillActive]}>
      {imageUrl ? (
        <RemoteImage uri={imageUrl} style={styles.pillImage} contentFit="cover" />
      ) : (
        <View style={styles.pillImagePlaceholder}>
          <Text style={styles.pillLabelInitial}>{label.charAt(0)}</Text>
        </View>
      )}
      <Text style={[styles.pillLabel, active && styles.pillLabelActive]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  sectionHeader: {
    marginBottom: Spacing.two,
    gap: 4,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: Brand.ink,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: Brand.muted,
  },
  hero: {
    borderRadius: 20,
    padding: Spacing.four,
    minHeight: 180,
    backgroundColor: Brand.burgundy,
    overflow: 'hidden',
    marginBottom: Spacing.three,
    ...CardShadow,
  },
  heroOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.15)',
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: Brand.goldLight,
    letterSpacing: 1,
  },
  heroSubtitle: {
    fontSize: 16,
    color: Brand.cream,
    marginTop: Spacing.one,
    marginBottom: Spacing.three,
  },
  heroCta: {
    backgroundColor: Brand.gold,
    paddingHorizontal: Spacing.three,
    paddingVertical: 10,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  heroCtaText: {
    color: Brand.charcoal,
    fontWeight: '700',
    fontSize: 14,
  },
  pill: {
    alignItems: 'center',
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.two,
    borderRadius: 999,
    backgroundColor: Brand.white,
    borderWidth: 1,
    borderColor: Brand.border,
    minWidth: 72,
    maxWidth: 88,
    ...CardShadow,
  },
  pillActive: {
    backgroundColor: Brand.primary,
    borderColor: Brand.primary,
  },
  pillImage: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginBottom: 4,
  },
  pillImagePlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginBottom: 4,
    backgroundColor: Brand.creamDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillLabelInitial: {
    fontWeight: '700',
    color: Brand.primary,
    fontSize: 16,
  },
  pillLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Brand.ink,
    textAlign: 'center',
  },
  pillLabelActive: {
    color: Brand.white,
  },
  card: {
    backgroundColor: Brand.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Brand.border,
    padding: Spacing.three,
    ...CardShadow,
  },
});
