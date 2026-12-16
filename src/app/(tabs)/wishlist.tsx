import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/ui/app-icon';
import { ScreenHeader } from '@/components/ui/screen-header';
import { RemoteImage } from '@/components/ui/remote-image';
import { Money } from '@/components/ui/forms';
import { Brand } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { href } from '@/lib/href';
import { getWineImageUrl } from '@/lib/wine-image';
import { wishlistApi } from '@/services/api';
import { ApiError, type Wine } from '@/services/api/types';

export default function WishlistScreen() {
  const [wines, setWines] = useState<Wine[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await wishlistApi.list();
      setWines(res.data ?? []);
    } catch (e) {
      setError(e instanceof ApiError ? e.firstError() : 'Could not load wishlist');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load();
    }, [load]),
  );

  async function remove(wineId: number) {
    try {
      await wishlistApi.remove(wineId);
      setWines((prev) => prev.filter((w) => w.id !== wineId));
    } catch (e) {
      setError(e instanceof ApiError ? e.firstError() : 'Could not remove');
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title="Wishlist" subtitle="Wines you saved" />
      {loading && wines.length === 0 ? (
        <ActivityIndicator color={Brand.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={wines}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={Brand.primary} />}
          ListEmptyComponent={<Text style={styles.empty}>{error ?? 'No saved wines yet.'}</Text>}
          renderItem={({ item }) => (
            <Pressable style={styles.card} onPress={() => router.push(href(`/wine/${item.id}`))}>
              <RemoteImage uri={getWineImageUrl(item)} style={styles.thumb} contentFit="contain" />
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.name}</Text>
                {item.price_from != null && <Money amount={item.price_from} currency={item.currency} />}
              </View>
              <Pressable onPress={() => remove(item.id)}>
                <Text style={styles.remove}>Remove</Text>
              </Pressable>
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Brand.cream },
  title: { fontSize: 28, fontWeight: '700', color: Brand.ink, padding: Spacing.four },
  list: { padding: Spacing.four, paddingBottom: 100 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    backgroundColor: Brand.white,
    borderRadius: 16,
    padding: Spacing.three,
    marginBottom: Spacing.two,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  thumb: { width: 56, height: 72, borderRadius: 8 },
  name: { fontWeight: '700', color: Brand.ink, marginBottom: 4 },
  remove: { color: Brand.primary, fontWeight: '600' },
  empty: { textAlign: 'center', color: Brand.muted, marginTop: 40 },
});
