import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { StyleSheet, View, type ImageStyle, type StyleProp, type ViewStyle } from 'react-native';

import { Brand } from '@/constants/brand';
import { resolveMediaUrl } from '@/lib/media';

import { AppIcon } from './app-icon';

type Props = {
  uri?: string | null;
  path?: string | null;
  style?: StyleProp<ImageStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  contentFit?: 'cover' | 'contain';
  placeholderIcon?: 'wine' | 'sparkles' | 'person';
};

export function RemoteImage({
  uri,
  path,
  style,
  containerStyle,
  contentFit = 'cover',
  placeholderIcon = 'wine',
}: Props) {
  const resolved = resolveMediaUrl(uri?.match(/^https?:\/\//i) ? uri : (path ?? uri));
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [resolved]);

  if (!resolved || failed) {
    return (
      <View style={[styles.placeholder, containerStyle, style as ViewStyle]}>
        <AppIcon name={placeholderIcon} size={28} color={Brand.muted} />
      </View>
    );
  }

  return (
    <Image
      source={{ uri: resolved }}
      style={[styles.image, style]}
      contentFit={contentFit}
      transition={200}
      onError={() => setFailed(true)}
    />
  );
}

const styles = StyleSheet.create({
  image: {
    backgroundColor: Brand.creamDark,
  },
  placeholder: {
    backgroundColor: Brand.creamDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
});