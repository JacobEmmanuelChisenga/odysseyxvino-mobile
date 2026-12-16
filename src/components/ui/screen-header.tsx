import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/ui/app-icon';
import { Brand, CardShadow } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { href } from '@/lib/href';

type BackVariant = 'solid' | 'overlay';

export function BackButton({
  onPress,
  variant = 'solid',
}: {
  onPress?: () => void;
  variant?: BackVariant;
}) {
  function goBack() {
    if (onPress) {
      onPress();
      return;
    }
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace(href('/(tabs)'));
  }

  return (
    <Pressable
      onPress={goBack}
      hitSlop={8}
      style={[styles.backBtn, variant === 'overlay' && styles.backBtnOverlay]}
      accessibilityRole="button"
      accessibilityLabel="Go back"
    >
      <AppIcon name="chevron-left" size={20} color={Brand.primary} />
    </Pressable>
  );
}

export function ScreenHeader({
  title,
  subtitle,
  right,
  onBack,
}: {
  title?: string;
  subtitle?: string;
  right?: ReactNode;
  onBack?: () => void;
}) {
  return (
    <View style={styles.header}>
      <BackButton onPress={onBack} />
      <View style={styles.titles}>
        {title ? <Text style={styles.title} numberOfLines={1}>{title}</Text> : null}
        {subtitle ? <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text> : null}
      </View>
      <View style={styles.right}>{right ?? <View style={styles.rightSpacer} />}</View>
    </View>
  );
}

export function OverlayBackButton({ onPress }: { onPress?: () => void }) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.overlayWrap, { top: insets.top + Spacing.two }]}>
      <BackButton variant="overlay" onPress={onPress} />
    </View>
  );
}

export function OverlayTopActions({
  onBack,
  right,
}: {
  onBack?: () => void;
  right?: ReactNode;
}) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.overlayActions, { top: insets.top + Spacing.two }]}>
      <BackButton variant="overlay" onPress={onBack} />
      {right ?? <View style={styles.rightSpacer} />}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.two,
  },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Brand.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Brand.border,
    ...CardShadow,
  },
  backBtnOverlay: {
    backgroundColor: 'rgba(255,255,255,0.94)',
  },
  titles: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: Brand.ink,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 13,
    color: Brand.muted,
    fontWeight: '600',
    marginTop: 1,
  },
  right: {
    minWidth: 42,
    alignItems: 'flex-end',
  },
  rightSpacer: {
    width: 42,
    height: 42,
  },
  overlayWrap: {
    position: 'absolute',
    left: Spacing.four,
    zIndex: 20,
  },
  overlayActions: {
    position: 'absolute',
    left: Spacing.four,
    right: Spacing.four,
    zIndex: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
