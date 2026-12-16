import { Image } from 'expo-image';
import { StyleSheet, Text, View, type ImageStyle, type StyleProp, type ViewStyle } from 'react-native';

import { AppName, AppTagline, Brand } from '@/constants/brand';
import { odysseyLogo } from '@/lib/assets';

type Props = {
  size?: number;
  showWordmark?: boolean;
  /** Full logo lockup (bottle + glass + wordmark in the asset). */
  fullLockup?: boolean;
  variant?: 'default' | 'onDark' | 'framed';
  style?: StyleProp<ViewStyle>;
  imageStyle?: StyleProp<ImageStyle>;
};

/** Brand mark for Odyssey X Vino. Name kept for existing imports. */
export function VinoLifeLogo({
  size = 120,
  showWordmark = false,
  fullLockup = false,
  variant = 'default',
  style,
  imageStyle,
}: Props) {
  const framed = variant === 'framed';
  const onDark = variant === 'onDark';

  if (fullLockup) {
    const width = Math.round(size * 2.2);
    const height = Math.round(size * 1.35);
    return (
      <View style={[styles.wrap, style]}>
        <View
          style={[
            framed && styles.frame,
            framed && { width: width + 40, height: height + 36, borderRadius: 28 },
          ]}
        >
          <Image
            source={odysseyLogo}
            style={[{ width, height }, framed && styles.imageFramed, imageStyle]}
            contentFit="contain"
            accessibilityLabel={AppName}
          />
        </View>
        {showWordmark ? (
          <Text style={[styles.tagline, onDark && styles.taglineOnDark]}>{AppTagline}</Text>
        ) : null}
      </View>
    );
  }

  return (
    <View style={[styles.wrap, style]}>
      <View
        style={[
          framed && styles.frame,
          framed && { width: size + 36, height: size + 36 },
        ]}
      >
        <Image
          source={odysseyLogo}
          style={[
            styles.image,
            { width: size, height: size },
            framed && styles.imageFramed,
            imageStyle,
          ]}
          contentFit="contain"
          accessibilityLabel={AppName}
        />
      </View>
      {showWordmark ? (
        <View style={styles.wordmark}>
          <Text style={[styles.name, onDark && styles.nameOnDark]}>{AppName}</Text>
          <Text style={[styles.tagline, onDark && styles.taglineOnDark]}>{AppTagline}</Text>
        </View>
      ) : null}
    </View>
  );
}

export const OdysseyLogo = VinoLifeLogo;

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    gap: 12,
  },
  frame: {
    borderWidth: 1.5,
    borderColor: Brand.border,
    borderRadius: 28,
    backgroundColor: Brand.white,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
  },
  image: {
    borderRadius: 12,
  },
  imageFramed: {
    borderRadius: 16,
  },
  wordmark: {
    alignItems: 'center',
    gap: 4,
  },
  name: {
    fontSize: 28,
    fontWeight: '700',
    color: Brand.ink,
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  nameOnDark: {
    color: Brand.white,
  },
  tagline: {
    fontSize: 11,
    fontWeight: '600',
    color: Brand.muted,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  taglineOnDark: {
    color: Brand.creamDark,
  },
});
