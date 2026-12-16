import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FeedPostCard } from '@/components/community/feed-post-card';
import { ScreenHeader } from '@/components/ui/screen-header';
import { AppIcon } from '@/components/ui/app-icon';
import { Brand } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { href } from '@/lib/href';
import { openInboxChat } from '@/lib/inbox-chat';
import { communityApi } from '@/services/api';
import type { CommunityPost, CommunityProfile } from '@/services/api/types';

export default function CommunityUserScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token, user } = useAuth();
  const [profile, setProfile] = useState<CommunityProfile | null>(null);
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [openingChat, setOpeningChat] = useState(false);

  useEffect(() => {
    (async () => {
      const userId = Number(id);
      try {
        const [profileRes, feedRes] = await Promise.all([
          communityApi.showUser(userId),
          communityApi.feed({ user_id: userId }),
        ]);
        setProfile(profileRes.data);
        setPosts(feedRes.data ?? []);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  async function openMessage() {
    if (!token) {
      router.push(href('/(auth)/login'));
      return;
    }
    if (user?.id === Number(id)) return;

    setOpeningChat(true);
    try {
      await openInboxChat(Number(id), profile?.display_name ?? 'Member');
    } finally {
      setOpeningChat(false);
    }
  }

  if (loading || !profile) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScreenHeader title="Profile" />
        <ActivityIndicator color={Brand.primary} style={{ marginTop: 40 }} />
      </SafeAreaView>
    );
  }

  const isSelf = user?.id === profile.id;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title="Member" />
      <FlatList
        data={posts}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View style={styles.profileCard}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {profile.display_name.slice(0, 2).toUpperCase()}
              </Text>
            </View>
            <Text style={styles.name}>{profile.display_name}</Text>
            <Text style={styles.bio}>{profile.bio ?? 'Wine enthusiast'}</Text>
            <Text style={styles.stats}>{profile.posts_count ?? 0} posts</Text>
            {!isSelf ? (
              <Pressable
                style={[styles.messageBtn, openingChat && styles.messageBtnDisabled]}
                onPress={openMessage}
                disabled={openingChat}
              >
                <AppIcon name="message" size={16} color={Brand.white} />
                <Text style={styles.messageBtnText}>Message</Text>
              </Pressable>
            ) : null}
          </View>
        }
        renderItem={({ item }) => <FeedPostCard post={item} />}
        ListEmptyComponent={
          <Text style={styles.empty}>No posts from this member yet.</Text>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Brand.cream },
  content: {
    paddingHorizontal: Spacing.four,
    paddingBottom: 100,
  },
  profileCard: {
    alignItems: 'center',
    backgroundColor: Brand.white,
    borderRadius: 24,
    padding: Spacing.four,
    marginBottom: Spacing.three,
    gap: 6,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  avatarText: {
    color: Brand.white,
    fontWeight: '800',
    fontSize: 22,
  },
  name: {
    fontSize: 22,
    fontWeight: '700',
    color: Brand.ink,
  },
  bio: {
    fontSize: 14,
    color: Brand.muted,
  },
  stats: {
    marginTop: 4,
    fontSize: 13,
    fontWeight: '700',
    color: Brand.primary,
  },
  messageBtn: {
    marginTop: Spacing.two,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Brand.primary,
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  messageBtnDisabled: { opacity: 0.7 },
  messageBtnText: {
    color: Brand.white,
    fontWeight: '700',
    fontSize: 14,
  },
  empty: {
    textAlign: 'center',
    color: Brand.muted,
    marginTop: Spacing.four,
  },
});
