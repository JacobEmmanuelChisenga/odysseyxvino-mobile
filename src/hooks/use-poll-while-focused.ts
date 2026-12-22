import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

import { useRefreshOnAppActive } from '@/hooks/use-refresh-on-app-active';

const DEFAULT_INTERVAL_MS = 10000;

export function usePollWhileFocused(refresh: () => void, intervalMs = DEFAULT_INTERVAL_MS): void {
  useFocusEffect(
    useCallback(() => {
      const timer = setInterval(() => {
        refresh();
      }, intervalMs);

      return () => clearInterval(timer);
    }, [refresh, intervalMs]),
  );

  useRefreshOnAppActive(refresh);
}
