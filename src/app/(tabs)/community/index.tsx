import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { InboxConversationList } from '@/components/community/inbox-conversation-list';
import { FeedPostCard } from '@/components/community/feed-post-card';
import { AppIcon } from '@/components/ui/app-icon';
import { Brand, CardShadow } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { href } from '@/lib/href';
import { openInboxChat } from '@/lib/inbox-chat';
import { communityApi, inboxApi, isBenignApiCancellation } from '@/services/api';
import { ApiError, type ChatRoom, type CommunityPost, type InboxConversation } from '@/services/api/types';

export default function CommunityScreen() {
  const { token, user } = useAuth();
  const [tab, setTab] = useState<'feed' | 'rooms' | 'messages'>('feed');
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [conversations, setConversations] = useState<InboxConversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [likingId, setLikingId] = useState<number | null>(null);
  const [inboxUnread, setInboxUnread] = useState(0);
  const [openingChat, setOpeningChat] = useState(false);

  const loadFeed = useCallback(async () => {
    setLoading(true);
    try {
      const [feedRes, roomsRes] = await Promise.all([
        communityApi.feed(),
        communityApi.rooms(),
      ]);
      setPosts(feedRes.data ?? []);
      setRooms(roomsRes.data ?? []);
    } catch (e) {
      if (!isBenignApiCancellation(e)) {
        throw e;
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMessages = useCallback(async () => {
    if (!token) {
      setConversations([]);
      setInboxUnread(0);
      return;
    }
    setMessagesLoading(true);
    try {
      const res = await inboxApi.list();
      setConversations(res.data ?? []);
      setInboxUnread(res.meta?.unread_count ?? 0);
    } finally {
      setMessagesLoading(false);
    }
  }, [token]);

  const loadInboxBadge = useCallback(async () => {
    if (!token) {
      setInboxUnread(0);
      return;
    }
    try {
      const res = await inboxApi.list();
      setInboxUnread(res.meta?.unread_count ?? 0);
    } catch {
      // ignore badge errors
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      loadFeed();
      loadInboxBadge();
      if (tab === 'messages') {
        loadMessages();
      }
    }, [loadFeed, loadInboxBadge, loadMessages, tab]),
  );

  async function toggleLike(post: CommunityPost) {
    if (!token) {
      router.push(href('/(auth)/login'));
      return;
    }
    setLikingId(post.id);
    try {
      const res = await communityApi.toggleLike(post.id);
      setPosts((current) =>
        current.map((item) =>
          item.id === post.id
            ? {
                ...item,
                liked_by_me: res.liked,
                reactions_count: res.reactions_count,
              }
            : item,
        ),
      );
    } catch (e) {
      if (e instanceof ApiError) {
        // ignore for now
      }
    } finally {
      setLikingId(null);
    }
  }

  async function messageAuthor(author: { id: number; display_name: string }) {
    if (!token) {
      router.push(href('/(auth)/login'));
      return;
    }
    if (user?.id === author.id) return;

    setOpeningChat(true);
    try {
      await openInboxChat(author.id, author.display_name);
    } finally {
      setOpeningChat(false);
    }
  }

  function selectTab(next: 'feed' | 'rooms' | 'messages') {
    setTab(next);
    if (next === 'messages') {
      loadMessages();
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Community</Text>
          <Text style={styles.subtitle}>Share, discover, and talk wine</Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            style={styles.iconBtn}
            onPress={() => router.push(href('/community/inbox'))}
            hitSlop={8}
          >
            <AppIcon name="message" size={20} color={Brand.ink} />
            {inboxUnread > 0 ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {inboxUnread > 9 ? '9+' : inboxUnread}
                </Text>
              </View>
            ) : null}
          </Pressable>
          <Pressable
            style={styles.iconBtn}
            onPress={() => router.push(href('/notifications'))}
            hitSlop={8}
          >
            <AppIcon name="bell" size={20} color={Brand.ink} />
          </Pressable>
        </View>
      </View>

      <View style={styles.tabs}>
        <Pressable
          onPress={() => selectTab('feed')}
          style={[styles.tab, tab === 'feed' && styles.tabActive]}
        >
          <Text style={[styles.tabText, tab === 'feed' && styles.tabTextActive]}>For You</Text>
        </Pressable>
        <Pressable
          onPress={() => selectTab('messages')}
          style={[styles.tab, tab === 'messages' && styles.tabActive]}
        >
          <Text style={[styles.tabText, tab === 'messages' && styles.tabTextActive]}>Messages</Text>
          {inboxUnread > 0 ? <View style={styles.tabDot} /> : null}
        </Pressable>
        <Pressable
          onPress={() => selectTab('rooms')}
          style={[styles.tab, tab === 'rooms' && styles.tabActive]}
        >
          <Text style={[styles.tabText, tab === 'rooms' && styles.tabTextActive]}>Communities</Text>
        </Pressable>
      </View>

      {openingChat ? (
        <View style={styles.chatOverlay}>
          <ActivityIndicator color={Brand.primary} />
        </View>
      ) : null}

      {tab === 'feed' ? (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl refreshing={loading} onRefresh={loadFeed} tintColor={Brand.primary} />
          }
          showsVerticalScrollIndicator={false}
        >
          <Pressable
            style={styles.composeCard}
            onPress={() =>
              token
                ? router.push(href('/community/create-post'))
                : router.push(href('/(auth)/login'))
            }
          >
            <View style={styles.composeAvatar}>
              <AppIcon name="pencil" size={16} color={Brand.primary} />
            </View>
            <Text style={styles.composeText}>Share what you&apos;re drinking…</Text>
            <AppIcon name="chevron-right" size={18} color={Brand.muted} />
          </Pressable>

          {loading && posts.length === 0 ? (
            <ActivityIndicator color={Brand.primary} style={{ marginTop: 24 }} />
          ) : (
            posts.map((post) => (
              <FeedPostCard
                key={post.id}
                post={post}
                onLike={() => toggleLike(post)}
                liking={likingId === post.id}
                canMessage={
                  Boolean(token && post.author?.id && user?.id !== post.author?.id)
                }
                onMessageAuthor={
                  post.author
                    ? () => messageAuthor({
                        id: post.author!.id,
                        display_name: post.author!.display_name,
                      })
                    : undefined
                }
              />
            ))
          )}
        </ScrollView>
      ) : null}

      {tab === 'messages' ? (
        token ? (
          <InboxConversationList
            items={conversations ?? []}
            loading={messagesLoading}
            onRefresh={loadMessages}
          />
        ) : (
          <View style={styles.loginPrompt}>
            <Text style={styles.loginPromptText}>Sign in to see your private messages.</Text>
            <Pressable
              style={styles.loginBtn}
              onPress={() => router.push(href('/(auth)/login'))}
            >
              <Text style={styles.loginBtnText}>Sign in</Text>
            </Pressable>
          </View>
        )
      ) : null}

      {tab === 'rooms' ? (
        <FlatList
          data={rooms}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl refreshing={loading} onRefresh={loadFeed} tintColor={Brand.primary} />
          }
          ListEmptyComponent={
            loading ? (
              <ActivityIndicator color={Brand.primary} style={{ marginTop: 24 }} />
            ) : (
              <Text style={styles.emptyRooms}>No topic rooms yet.</Text>
            )
          }
          renderItem={({ item }) => (
            <Pressable
              style={styles.roomCard}
              onPress={() => router.push(href(`/community/room/${item.id}`))}
            >
              <View style={styles.roomIcon}>
                <AppIcon name="message" size={18} color={Brand.primary} />
              </View>
              <View style={styles.roomCopy}>
                <Text style={styles.roomName}>{item.name}</Text>
                {item.description ? (
                  <Text style={styles.roomDesc} numberOfLines={2}>{item.description}</Text>
                ) : null}
              </View>
              <AppIcon name="chevron-right" size={18} color={Brand.muted} />
            </Pressable>
          )}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Brand.cream },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.two,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: Brand.ink,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    color: Brand.muted,
    marginTop: 2,
    fontWeight: '600',
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconBtn: {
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
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#B42318',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: Brand.cream,
  },
  badgeText: {
    color: Brand.white,
    fontSize: 10,
    fontWeight: '800',
  },
  tabs: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: Spacing.four,
    marginBottom: Spacing.two,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: Brand.white,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  tabActive: {
    backgroundColor: Brand.primary,
    borderColor: Brand.primary,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '700',
    color: Brand.ink,
  },
  tabTextActive: {
    color: Brand.white,
  },
  tabDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#B42318',
  },
  chatOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255,255,255,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  content: {
    paddingHorizontal: Spacing.four,
    paddingBottom: 100,
  },
  composeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Brand.white,
    borderRadius: 18,
    padding: Spacing.three,
    marginBottom: Spacing.three,
    borderWidth: 1,
    borderColor: Brand.border,
    ...CardShadow,
  },
  composeAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Brand.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  composeText: {
    flex: 1,
    fontSize: 15,
    color: Brand.muted,
    fontWeight: '600',
  },
  loginPrompt: {
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.six,
    gap: Spacing.three,
  },
  loginPromptText: {
    color: Brand.muted,
    fontSize: 15,
    textAlign: 'center',
  },
  loginBtn: {
    backgroundColor: Brand.primary,
    borderRadius: 999,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  loginBtnText: {
    color: Brand.white,
    fontWeight: '700',
    fontSize: 15,
  },
  emptyRooms: {
    textAlign: 'center',
    color: Brand.muted,
    marginTop: Spacing.four,
  },
  roomCard: {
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
  roomIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Brand.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roomCopy: { flex: 1, minWidth: 0 },
  roomName: {
    fontWeight: '700',
    color: Brand.ink,
    fontSize: 15,
  },
  roomDesc: {
    marginTop: 2,
    fontSize: 13,
    color: Brand.muted,
    lineHeight: 18,
  },
});
