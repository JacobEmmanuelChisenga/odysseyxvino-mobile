import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/components/ui/app-icon';
import { RemoteImage } from '@/components/ui/remote-image';
import { Brand, CardShadow } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { storageUrl } from '@/lib/media';
import { href } from '@/lib/href';
import type { CommunityPost } from '@/services/api/types';

function formatWhen(value: string): string {
  const date = new Date(value);
  const diffMs = Date.now() - date.getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

export function FeedPostCard({
  post,
  onLike,
  liking,
  canMessage,
  onMessageAuthor,
}: {
  post: CommunityPost;
  onLike?: () => void;
  liking?: boolean;
  canMessage?: boolean;
  onMessageAuthor?: () => void;
}) {
  const authorName = post.author?.display_name ?? 'Member';
  const imageUri = post.media?.[0]?.image_path
    ? storageUrl(post.media[0].image_path)
    : post.wine?.image_path
      ? storageUrl(post.wine.image_path)
      : null;

  return (
    <Pressable
      style={styles.card}
      onPress={() => router.push(href(`/community/post/${post.id}`))}
    >
      <Pressable
        style={styles.authorRow}
        onPress={() => post.author?.id && router.push(href(`/community/user/${post.author.id}`))}
      >
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{authorName.slice(0, 2).toUpperCase()}</Text>
        </View>
        <View style={styles.authorCopy}>
          <Text style={styles.authorName}>{authorName}</Text>
          <Text style={styles.when}>{formatWhen(post.created_at)}</Text>
        </View>
      </Pressable>

      {post.content ? <Text style={styles.body}>{post.content}</Text> : null}

      {imageUri ? <RemoteImage uri={imageUri} style={styles.image} contentFit="cover" /> : null}

      {post.wine ? (
        <Pressable
          style={styles.wineChip}
          onPress={() => router.push(href(`/wine/${post.wine!.id}`))}
        >
          <AppIcon name="wine" size={14} color={Brand.primary} />
          <Text style={styles.wineName} numberOfLines={1}>{post.wine.name}</Text>
          {post.wine.price_from != null ? (
            <Text style={styles.winePrice}>
              {post.wine.currency} {Number(post.wine.price_from).toFixed(0)}
            </Text>
          ) : null}
        </Pressable>
      ) : null}

      <View style={styles.actions}>
        <Pressable
          style={styles.actionBtn}
          onPress={onLike}
          disabled={liking || !onLike}
          hitSlop={6}
        >
          <AppIcon
            name={post.liked_by_me ? 'heart-filled' : 'heart'}
            size={18}
            color={post.liked_by_me ? Brand.primary : Brand.muted}
          />
          <Text style={[styles.actionText, post.liked_by_me && styles.actionTextActive]}>
            {post.reactions_count ?? 0}
          </Text>
        </Pressable>
        <Pressable
          style={styles.actionBtn}
          onPress={() => router.push(href(`/community/post/${post.id}`))}
          hitSlop={6}
        >
          <AppIcon name="message" size={18} color={Brand.muted} />
          <Text style={styles.actionText}>{post.comments_count ?? 0}</Text>
        </Pressable>
        {canMessage && onMessageAuthor ? (
          <Pressable style={styles.actionBtn} onPress={onMessageAuthor} hitSlop={6}>
            <AppIcon name="person" size={18} color={Brand.primary} />
            <Text style={[styles.actionText, styles.actionTextPrimary]}>Chat</Text>
          </Pressable>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Brand.white,
    borderRadius: 22,
    padding: Spacing.three,
    marginBottom: Spacing.three,
    gap: Spacing.two,
    ...CardShadow,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: Brand.white,
    fontWeight: '800',
    fontSize: 13,
  },
  authorCopy: { flex: 1 },
  authorName: {
    fontWeight: '700',
    color: Brand.ink,
    fontSize: 15,
  },
  when: {
    fontSize: 12,
    color: Brand.muted,
    marginTop: 1,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
    color: Brand.charcoal,
  },
  image: {
    height: 220,
    borderRadius: 16,
    backgroundColor: Brand.creamDark,
  },
  wineChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Brand.cream,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  wineName: {
    flex: 1,
    fontWeight: '700',
    color: Brand.primary,
    fontSize: 13,
  },
  winePrice: {
    fontWeight: '700',
    color: Brand.ink,
    fontSize: 13,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.three,
    borderTopWidth: 1,
    borderTopColor: Brand.border,
    paddingTop: Spacing.two,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionText: {
    fontSize: 13,
    fontWeight: '600',
    color: Brand.muted,
  },
  actionTextActive: {
    color: Brand.primary,
  },
  actionTextPrimary: {
    color: Brand.primary,
  },
});
