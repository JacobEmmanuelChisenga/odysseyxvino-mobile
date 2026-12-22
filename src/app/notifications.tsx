import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppIcon, type AppIconName } from '@/components/ui/app-icon';
import { ScreenHeader } from '@/components/ui/screen-header';
import { usePollWhileFocused } from '@/hooks/use-poll-while-focused';
import { Brand } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { notificationsApi } from '@/services/api';
import { ApiError, type AppNotification } from '@/services/api/types';

function notificationIcon(type: string): AppIconName {
  const lower = type.toLowerCase();
  if (lower.includes('order')) return 'box';
  if (lower.includes('message')) return 'message';
  return 'bell';
}

function formatNotification(n: AppNotification): { text: string } {
  const title = (n.data?.title as string) ?? n.type;
  const body = (n.data?.body as string) ?? (n.data?.message as string) ?? '';
  return { text: body || title };
}

export default function NotificationsScreen() {
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setError(null);
    try {
      const res = await notificationsApi.list();
      setItems(res.data ?? []);
    } catch (e) {
      if (!quiet) {
        setError(e instanceof ApiError ? e.firstError() : 'Could not load notifications');
      }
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

  usePollWhileFocused(
    useCallback(() => {
      void load(true);
    }, [load]),
  );

  async function markAll() {
    try {
      await notificationsApi.markAllRead();
      await load();
    } catch (e) {
      Alert.alert('Error', e instanceof ApiError ? e.firstError() : 'Failed');
    }
  }

  async function markOne(id: string) {
    try {
      await notificationsApi.markRead(id);
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read_at: new Date().toISOString() } : n)));
    } catch {
      // ignore
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="Notifications"
        right={
          items.some((n) => !n.read_at) ? (
            <Pressable onPress={markAll} hitSlop={8}>
              <Text style={styles.markAll}>Mark all</Text>
            </Pressable>
          ) : undefined
        }
      />

      {loading && items.length === 0 ? (
        <ActivityIndicator color={Brand.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={() => load()} tintColor={Brand.primary} />}
          ListEmptyComponent={<Text style={styles.empty}>{error ?? 'No notifications yet.'}</Text>}
          renderItem={({ item }) => {
            const { text } = formatNotification(item);
            const icon = notificationIcon(item.type);
            return (
              <Pressable
                style={[styles.row, !item.read_at && styles.unread]}
                onPress={() => markOne(item.id)}
              >
                <AppIcon name={icon} size={22} color={Brand.primary} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.text}>{text}</Text>
                  {item.created_at && (
                    <Text style={styles.time}>{new Date(item.created_at).toLocaleString()}</Text>
                  )}
                </View>
              </Pressable>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Brand.cream },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
  },
  title: { fontSize: 28, fontWeight: '700', color: Brand.ink },
  markAll: { color: Brand.primary, fontWeight: '600' },
  list: { padding: Spacing.four, paddingBottom: 100 },
  row: {
    flexDirection: 'row',
    gap: Spacing.two,
    backgroundColor: Brand.white,
    borderRadius: 14,
    padding: Spacing.three,
    marginBottom: Spacing.two,
    borderWidth: 1,
    borderColor: Brand.border,
    alignItems: 'flex-start',
  },
  unread: { borderColor: Brand.primary, backgroundColor: Brand.creamDark },
  text: { fontWeight: '600', color: Brand.ink },
  time: { fontSize: 13, color: Brand.muted, marginTop: 4 },
  empty: { textAlign: 'center', color: Brand.muted, marginTop: 40 },
});
