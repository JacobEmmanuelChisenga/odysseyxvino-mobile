import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/components/ui/app-icon';
import { RemoteImage } from '@/components/ui/remote-image';
import { Brand, CardShadow } from '@/constants/brand';
import { Spacing } from '@/constants/theme';

type Props = {
  title: string;
  subtitle: string;
  cta: string;
  imageUrl?: string | null;
  onPress: () => void;
};

export function HomeHero({ title, subtitle, cta, imageUrl, onPress }: Props) {
  return (
    <Pressable onPress={onPress} style={styles.wrap}>
      <RemoteImage uri={imageUrl} style={styles.image} contentFit="cover" placeholderIcon="sparkles" />
      <View style={styles.overlay} />
      <View style={styles.content}>
        <Text style={styles.eyebrow}>Wine & Dine</Text>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
        <View style={styles.ctaRow}>
          <Text style={styles.cta}>{cta}</Text>
          <AppIcon name="chevron-right" size={16} color={Brand.goldLight} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    height: 200,
    borderRadius: 24,
    overflow: 'hidden',
    marginBottom: Spacing.four,
    backgroundColor: Brand.burgundy,
    ...CardShadow,
  },
  image: {
    ...StyleSheet.absoluteFill,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(26, 14, 18, 0.55)',
  },
  content: {
    flex: 1,
    padding: Spacing.four,
    justifyContent: 'flex-end',
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '700',
    color: Brand.goldLight,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: Brand.white,
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.88)',
    marginBottom: Spacing.two,
  },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  cta: {
    color: Brand.goldLight,
    fontWeight: '700',
    fontSize: 13,
  },
});
