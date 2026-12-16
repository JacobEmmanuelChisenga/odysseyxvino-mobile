import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { getDeliveryLocalityLabel } from '@/lib/current-location';
import { addressApi, unwrapResource } from '@/services/api';
import { useAuth } from '@/contexts/auth-context';

export function useDeliveryLocality() {
  const { token } = useAuth();
  const [label, setLabel] = useState('Detecting location…');

  const refresh = useCallback(async () => {
    try {
      if (token) {
        const res = await addressApi.list();
        const addresses = res.data ?? [];
        const preferred = addresses.find((a) => a.is_default) ?? addresses[0];
        if (preferred) {
          const parts = [preferred.area, preferred.city].filter(Boolean);
          setLabel(parts.length ? parts.join(', ') : preferred.city || preferred.address_line);
          return;
        }
      }
    } catch {
      // fall through to GPS
    }

    const gpsLabel = await getDeliveryLocalityLabel();
    if (gpsLabel) {
      setLabel(gpsLabel);
      return;
    }

    setLabel('Set delivery location');
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  return { deliveryLabel: label, refreshLocality: refresh };
}