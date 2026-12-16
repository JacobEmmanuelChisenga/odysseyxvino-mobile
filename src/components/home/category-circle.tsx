import { Pressable, StyleSheet, Text, View } from 'react-native';

import { RemoteImage } from '@/components/ui/remote-image';
import { Brand } from '@/constants/brand';

type Props = {
  label: string;
  imageUrl?: string | null;
  active?: boolean;
  onPress?: () => void;
  fallbackLetter?: string;
};

export function CategoryCircle({ label, imageUrl, active, onPress, fallbackLetter }: Props) {
  const letter = (fallbackLetter ?? label.charAt(0)).toUpperCase();
  const hasImage = Boolean(imageUrl);

  return (
    <Pressable onPress={onPress} style={styles.wrap}>
      <View style={[styles.ring, active && styles.ringActive]}>
        {hasImage ? (
          <RemoteImage uri={imageUrl} style={styles.image} contentFit="cover" />
        ) : (
          <View style={[styles.fallback, active && styles.fallbackActive]}>
            <Text style={[styles.fallbackText, active && styles.fallbackTextActive]}>{letter}</Text>
          </View>
        )}
      </View>
      <Text style={[styles.label, active && styles.labelActive]} numberOfLines={2}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: 76,
    alignItems: 'center',
    gap: 8,
  },
  ring: {
    width: 72,
    height: 72,
    borderRadius: 36,
    padding: 3,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  ringActive: {
    borderColor: Brand.primary,
  },
  image: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Brand.creamDark,
  },
  fallback: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Brand.white,
    borderWidth: 1,
    borderColor: Brand.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackActive: {
    backgroundColor: Brand.primary,
    borderColor: Brand.primary,
  },
  fallbackText: {
    fontSize: 22,
    fontWeight: '700',
    color: Brand.primary,
  },
  fallbackTextActive: {
    color: Brand.white,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: Brand.charcoal,
    textAlign: 'center',
    lineHeight: 16,
  },
  labelActive: {
    color: Brand.primary,
    fontWeight: '700',
  },
});
