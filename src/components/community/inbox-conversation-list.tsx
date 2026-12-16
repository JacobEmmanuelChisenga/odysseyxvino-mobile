import { router } from 'expo-router';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AppIcon } from '@/components/ui/app-icon';
import { Brand, CardShadow } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { href } from '@/lib/href';
import type { InboxConversation } from '@/services/api/types';

function previewTime(value?: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  const diffMs = Date.now() - date.getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

export function InboxConversationList({
  items,
  loading,
  onRefresh,
}: {
  items: InboxConversation[];
  loading: boolean;
  onRefresh: () => void;
}) {
  return (
    <FlatList
      data={items}
      keyExtractor={(item) => String(item.id)}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={loading} onRefresh={onRefresh} tintColor={Brand.primary} />
      }
      ListEmptyComponent={
        loading ? (
          <ActivityIndicator color={Brand.primary} style={{ marginTop: 24 }} />
        ) : (
          <View style={styles.emptyWrap}>
            <AppIcon name="message" size={32} color={Brand.muted} />
            <Text style={styles.emptyTitle}>No chats yet</Text>
            <Text style={styles.empty}>
              Each person you message appears here. Start from Chat on a post or Message on a profile.
            </Text>
          </View>
        )
      }
      renderItem={({ item }) => (
        <Pressable
          style={[styles.row, item.has_unread && styles.rowUnread]}
          onPress={() =>
            router.push(
              href(
                `/community/inbox/${item.id}?name=${encodeURIComponent(
                  item.other_user?.display_name ?? 'Member',
                )}`,
              ),
            )
          }
        >
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {(item.other_user?.display_name ?? 'M').slice(0, 2).toUpperCase()}
            </Text>
          </View>
          <View style={styles.copy}>
            <Text style={[styles.name, item.has_unread && styles.nameUnread]}>
              {item.other_user?.display_name ?? 'Member'}
            </Text>
                <Text
                  style={[styles.preview, item.has_unread && styles.previewUnread]}
                  numberOfLines={1}
                >
                  {item.last_message?.body
                    ?? (item.last_message?.image_path ? 'Shared a photo' : 'Start chatting')}
                </Text>
          </View>
          <View style={styles.meta}>
            {item.last_message_at ? (
              <Text style={styles.time}>{previewTime(item.last_message_at)}</Text>
            ) : null}
            {item.has_unread ? <View style={styles.unreadDot} /> : null}
          </View>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Spacing.four,
    paddingBottom: 100,
  },
  emptyWrap: {
    alignItems: 'center',
    marginTop: Spacing.four,
    gap: 8,
    paddingHorizontal: Spacing.two,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Brand.ink,
  },
  empty: {
    textAlign: 'center',
    color: Brand.muted,
    lineHeight: 20,
    fontSize: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Brand.white,
    borderRadius: 18,
    padding: Spacing.three,
    marginBottom: Spacing.two,
    borderWidth: 1,
    borderColor: Brand.border,
    ...CardShadow,
  },
  rowUnread: {
    borderColor: Brand.primary,
    backgroundColor: '#FFF8F8',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: Brand.white,
    fontWeight: '800',
    fontSize: 14,
  },
  copy: { flex: 1, minWidth: 0 },
  name: {
    fontWeight: '700',
    color: Brand.ink,
    fontSize: 15,
  },
  nameUnread: {
    color: Brand.primary,
  },
  preview: {
    marginTop: 2,
    color: Brand.muted,
    fontSize: 13,
  },
  previewUnread: {
    color: Brand.charcoal,
    fontWeight: '600',
  },
  meta: {
    alignItems: 'flex-end',
    gap: 6,
  },
  time: {
    fontSize: 12,
    color: Brand.muted,
    fontWeight: '600',
  },
  unreadDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Brand.primary,
  },
});
