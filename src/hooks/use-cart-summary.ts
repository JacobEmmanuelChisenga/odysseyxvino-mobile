import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';

import { cartApi, unwrapCart } from '@/services/api';

export function useCartSummary() {
  const [itemCount, setItemCount] = useState(0);
  const [subtotal, setSubtotal] = useState(0);
  const [currency, setCurrency] = useState('ZMW');

  const refresh = useCallback(async () => {
    try {
      const cart = unwrapCart(await cartApi.get());
      setItemCount(cart.item_count ?? 0);
      setSubtotal(cart.subtotal ?? 0);
      setCurrency(cart.currency ?? 'ZMW');
    } catch {
      setItemCount(0);
      setSubtotal(0);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  return { itemCount, subtotal, currency, refresh };
}
