import { useEffect } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

export function useRefreshOnAppActive(refresh: () => void): void {
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state === 'active') {
        refresh();
      }
    });

    return () => sub.remove();
  }, [refresh]);
}
