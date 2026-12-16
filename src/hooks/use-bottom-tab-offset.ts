import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Space to reserve above the floating tab bar (icon well + padding). */
const TAB_BAR_CONTENT_HEIGHT = 72;

export function useBottomTabOffset(extra = 12): number {
  const insets = useSafeAreaInsets();
  return Math.max(insets.bottom, 8) + TAB_BAR_CONTENT_HEIGHT + extra;
}