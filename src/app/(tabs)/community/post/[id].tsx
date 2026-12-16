import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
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
import { ApiError, type CommunityComment, type CommunityPost } from '@/services/api/types';

type ReplyTarget = { id: number; name: string };

function CommentRow({
  comment,
  isCommentOwner,
  canReply,
  onReply,
  canMessageCommenter,
  onMessageCommenter,
  onEdit,
  onDelete,
  currentUserId,
  canMessageReplyAuthor,
  onMessageReplyAuthor,
  onEditReply,
  onDeleteReply,
}: {
  comment: CommunityComment;
  isCommentOwner: boolean;
  canReply?: boolean;
  onReply?: () => void;
  canMessageCommenter?: boolean;
  onMessageCommenter?: () => void;
  onEdit: () => void;
  onDelete: () => void;
  currentUserId?: number;
  canMessageReplyAuthor?: (reply: CommunityComment) => boolean;
  onMessageReplyAuthor?: (reply: CommunityComment) => void;
  onEditReply?: (reply: CommunityComment) => void;
  onDeleteReply?: (reply: CommunityComment) => void;
}) {
  return (
    <View style={styles.commentCard}>
      <View style={styles.commentHeader}>
        <Text style={styles.commentAuthor}>
          {comment.author?.display_name ?? 'Member'}
        </Text>
        <View style={styles.commentActions}>
          {canReply && onReply ? (
            <Pressable onPress={onReply} hitSlop={8}>
              <Text style={styles.commentActionText}>Reply</Text>
            </Pressable>
          ) : null}
          {canMessageCommenter && onMessageCommenter ? (
            <Pressable onPress={onMessageCommenter} hitSlop={8}>
              <Text style={styles.commentActionText}>Message</Text>
            </Pressable>
          ) : null}
          {isCommentOwner ? (
            <>
              <Pressable onPress={onEdit} hitSlop={8}>
                <Text style={styles.commentActionText}>Edit</Text>
              </Pressable>
              <Pressable onPress={onDelete} hitSlop={8}>
                <Text style={styles.commentActionDanger}>Delete</Text>
              </Pressable>
            </>
          ) : null}
        </View>
      </View>
      <Text style={styles.commentBody}>{comment.body}</Text>
      {comment.replies?.map((reply) => {
        const isReplyOwner = Boolean(currentUserId && reply.author?.id === currentUserId);
        const canMessageReply =
          canMessageReplyAuthor?.(reply) && reply.author?.id !== currentUserId;
        return (
          <View key={reply.id} style={styles.replyCard}>
            <View style={styles.commentHeader}>
              <Text style={styles.commentAuthor}>
                {reply.author?.display_name ?? 'Member'}
              </Text>
              <View style={styles.commentActions}>
                {canMessageReply && onMessageReplyAuthor ? (
                  <Pressable onPress={() => onMessageReplyAuthor(reply)} hitSlop={8}>
                    <Text style={styles.commentActionText}>Message</Text>
                  </Pressable>
                ) : null}
                {isReplyOwner && onEditReply && onDeleteReply ? (
                  <>
                    <Pressable onPress={() => onEditReply(reply)} hitSlop={8}>
                      <Text style={styles.commentActionText}>Edit</Text>
                    </Pressable>
                    <Pressable onPress={() => onDeleteReply(reply)} hitSlop={8}>
                      <Text style={styles.commentActionDanger}>Delete</Text>
                    </Pressable>
                  </>
                ) : null}
              </View>
            </View>
            <Text style={styles.commentBody}>{reply.body}</Text>
          </View>
        );
      })}
    </View>
  );
}

export default function PostDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token, user } = useAuth();
  const [post, setPost] = useState<CommunityPost | null>(null);
  const [comments, setComments] = useState<CommunityComment[]>([]);
  const [body, setBody] = useState('');
  const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
  const [replyingTo, setReplyingTo] = useState<ReplyTarget | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [liking, setLiking] = useState(false);
  const [openingChat, setOpeningChat] = useState(false);

  const canMessageAuthor = Boolean(
    token && post?.author?.id && user?.id !== post?.author?.id,
  );

  const load = useCallback(async () => {
    const postId = Number(id);
    try {
      const [postRes, commentsRes] = await Promise.all([
        communityApi.showPost(postId),
        communityApi.comments(postId),
      ]);
      setPost(postRes.data);
      setComments(commentsRes.data ?? []);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const isPostOwner = Boolean(user && post?.author?.id === user.id);

  function confirmReportPost() {
    if (!post || !token) return;

    const submitReport = async (reason: string) => {
      try {
        await communityApi.reportPost(post.id, reason || undefined);
        Alert.alert('Thanks', 'Moderators will review this post.');
      } catch (e) {
        Alert.alert('Error', e instanceof ApiError ? e.firstError() : 'Could not report post');
      }
    };

    Alert.alert('Report post', 'Why are you reporting this?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Spam', style: 'destructive', onPress: () => submitReport('Spam') },
      { text: 'Harassment', onPress: () => submitReport('Harassment') },
      { text: 'Other', onPress: () => submitReport('Other') },
    ]);
  }

  function confirmDeletePost() {
    if (!post) return;

    Alert.alert('Delete post?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await communityApi.deletePost(post.id);
            router.back();
          } catch (e) {
            Alert.alert('Error', e instanceof ApiError ? e.firstError() : 'Could not delete post');
          }
        },
      },
    ]);
  }

  async function submitComment() {
    if (!body.trim() || !post) return;
    if (!token) {
      router.push(href('/(auth)/login'));
      return;
    }
    setSubmitting(true);
    try {
      if (editingCommentId) {
        await communityApi.updateComment(editingCommentId, body.trim());
        setEditingCommentId(null);
      } else {
        await communityApi.addComment(post.id, body.trim(), replyingTo?.id);
        setReplyingTo(null);
      }
      setBody('');
      await load();
    } catch (e) {
      Alert.alert('Error', e instanceof ApiError ? e.firstError() : 'Could not save comment');
    } finally {
      setSubmitting(false);
    }
  }

  function startEditComment(comment: CommunityComment) {
    setEditingCommentId(comment.id);
    setReplyingTo(null);
    setBody(comment.body);
  }

  function startReply(comment: CommunityComment) {
    if (!comment.author) return;
    setReplyingTo({ id: comment.id, name: comment.author.display_name });
    setEditingCommentId(null);
    setBody('');
  }

  function cancelComposerMode() {
    setEditingCommentId(null);
    setReplyingTo(null);
    setBody('');
  }

  function confirmDeleteComment(comment: CommunityComment) {
    Alert.alert('Delete comment?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await communityApi.deleteComment(comment.id);
            if (editingCommentId === comment.id) {
              cancelComposerMode();
            }
            await load();
          } catch (e) {
            Alert.alert('Error', e instanceof ApiError ? e.firstError() : 'Could not delete comment');
          }
        },
      },
    ]);
  }

  async function toggleLike() {
    if (!post || !token) {
      router.push(href('/(auth)/login'));
      return;
    }
    setLiking(true);
    try {
      const res = await communityApi.toggleLike(post.id);
      setPost((current) =>
        current
          ? {
              ...current,
              liked_by_me: res.liked,
              reactions_count: res.reactions_count,
            }
          : current,
      );
    } finally {
      setLiking(false);
    }
  }

  async function messageUser(userId: number, displayName: string) {
    if (!token) {
      router.push(href('/(auth)/login'));
      return;
    }
    setOpeningChat(true);
    try {
      await openInboxChat(userId, displayName);
    } finally {
      setOpeningChat(false);
    }
  }

  async function messageAuthor() {
    if (!post?.author) return;
    await messageUser(post.author.id, post.author.display_name);
  }

  async function messageCommenter(comment: CommunityComment) {
    if (!comment.author?.id) return;
    await messageUser(comment.author.id, comment.author.display_name);
  }

  if (loading || !post) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScreenHeader title="Post" />
        <ActivityIndicator color={Brand.primary} style={{ marginTop: 40 }} />
      </SafeAreaView>
    );
  }

  const composerPlaceholder = editingCommentId
    ? 'Update your comment…'
    : replyingTo
      ? `Reply to ${replyingTo.name}…`
      : 'Add a comment…';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="Discussion"
        right={
          canMessageAuthor ? (
            <Pressable
              onPress={messageAuthor}
              hitSlop={8}
              style={styles.menuBtn}
              disabled={openingChat}
            >
              {openingChat ? (
                <ActivityIndicator color={Brand.primary} size="small" />
              ) : (
                <AppIcon name="message" size={20} color={Brand.ink} />
              )}
            </Pressable>
          ) : undefined
        }
      />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <FeedPostCard
            post={post}
            onLike={toggleLike}
            liking={liking}
            canMessage={canMessageAuthor}
            onMessageAuthor={messageAuthor}
          />

          {!isPostOwner && token ? (
            <Pressable style={styles.reportBtn} onPress={confirmReportPost}>
              <AppIcon name="bell" size={16} color={Brand.muted} />
              <Text style={styles.reportBtnText}>Report post</Text>
            </Pressable>
          ) : null}

          {isPostOwner ? (
            <View style={styles.postOwnerActions}>
              <Pressable
                style={styles.postOwnerBtn}
                onPress={() => router.push(href(`/community/create-post?postId=${post.id}`))}
              >
                <AppIcon name="pencil" size={16} color={Brand.primary} />
                <Text style={styles.postOwnerBtnText}>Edit post</Text>
              </Pressable>
              <Pressable style={styles.postOwnerBtnDanger} onPress={confirmDeletePost}>
                <Text style={styles.postOwnerBtnDangerText}>Delete post</Text>
              </Pressable>
            </View>
          ) : null}

          <Text style={styles.sectionTitle}>Comments</Text>
          {comments.length === 0 ? (
            <Text style={styles.empty}>No comments yet. Start the conversation.</Text>
          ) : (
            comments.map((comment) => (
              <CommentRow
                key={comment.id}
                comment={comment}
                currentUserId={user?.id}
                isCommentOwner={Boolean(user && comment.author?.id === user.id)}
                canReply={Boolean(token && !editingCommentId)}
                onReply={() => startReply(comment)}
                canMessageCommenter={
                  isPostOwner &&
                  Boolean(comment.author?.id && comment.author.id !== user?.id)
                }
                onMessageCommenter={() => messageCommenter(comment)}
                canMessageReplyAuthor={(reply) =>
                  isPostOwner && Boolean(reply.author?.id && reply.author.id !== user?.id)
                }
                onMessageReplyAuthor={messageCommenter}
                onEditReply={startEditComment}
                onDeleteReply={confirmDeleteComment}
                onEdit={() => startEditComment(comment)}
                onDelete={() => confirmDeleteComment(comment)}
              />
            ))
          )}
        </ScrollView>

        <View style={styles.composer}>
          {editingCommentId || replyingTo ? (
            <View style={styles.composerMeta}>
              <Text style={styles.composerMetaText}>
                {editingCommentId ? 'Editing comment' : `Replying to ${replyingTo?.name}`}
              </Text>
              <Pressable onPress={cancelComposerMode} hitSlop={8}>
                <Text style={styles.cancelEditText}>Cancel</Text>
              </Pressable>
            </View>
          ) : null}
          <View style={styles.composerRow}>
            <TextInput
              value={body}
              onChangeText={setBody}
              placeholder={composerPlaceholder}
              placeholderTextColor={Brand.muted}
              style={styles.input}
              multiline
            />
            <Pressable
              onPress={submitComment}
              disabled={submitting || !body.trim()}
              style={[styles.sendBtn, (!body.trim() || submitting) && styles.sendBtnDisabled]}
            >
              {submitting ? (
                <ActivityIndicator color={Brand.white} size="small" />
              ) : (
                <AppIcon name="chevron-right" size={18} color={Brand.white} />
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Brand.cream },
  flex: { flex: 1 },
  menuBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Brand.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Brand.border,
  },
  content: {
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.four,
  },
  reportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: Spacing.three,
    paddingVertical: 10,
  },
  reportBtnText: {
    color: Brand.muted,
    fontWeight: '600',
    fontSize: 14,
  },
  postOwnerActions: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: Spacing.three,
  },
  postOwnerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Brand.white,
    borderRadius: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  postOwnerBtnText: {
    color: Brand.primary,
    fontWeight: '700',
    fontSize: 14,
  },
  postOwnerBtnDanger: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF1F1',
    borderRadius: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  postOwnerBtnDangerText: {
    color: '#B42318',
    fontWeight: '700',
    fontSize: 14,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Brand.ink,
    marginBottom: Spacing.two,
  },
  empty: {
    color: Brand.muted,
    fontSize: 14,
    marginBottom: Spacing.three,
  },
  commentCard: {
    backgroundColor: Brand.white,
    borderRadius: 16,
    padding: Spacing.three,
    marginBottom: Spacing.two,
    borderWidth: 1,
    borderColor: Brand.border,
    gap: 4,
  },
  commentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  commentActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'flex-end',
  },
  commentActionText: {
    color: Brand.primary,
    fontWeight: '700',
    fontSize: 13,
  },
  commentActionDanger: {
    color: '#B42318',
    fontWeight: '700',
    fontSize: 13,
  },
  replyCard: {
    marginTop: Spacing.two,
    paddingLeft: Spacing.three,
    borderLeftWidth: 2,
    borderLeftColor: Brand.border,
    gap: 4,
  },
  commentAuthor: {
    fontWeight: '700',
    color: Brand.ink,
    fontSize: 14,
    flex: 1,
  },
  commentBody: {
    color: Brand.charcoal,
    fontSize: 14,
    lineHeight: 20,
  },
  composer: {
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
    borderTopWidth: 1,
    borderTopColor: Brand.border,
    backgroundColor: Brand.white,
    gap: 6,
  },
  composerMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  composerMetaText: {
    fontSize: 13,
    fontWeight: '600',
    color: Brand.muted,
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  cancelEditText: { color: Brand.primary, fontWeight: '700', fontSize: 13 },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 100,
    borderWidth: 1,
    borderColor: Brand.border,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: Brand.cream,
    color: Brand.ink,
    fontSize: 15,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: { opacity: 0.5 },
});
