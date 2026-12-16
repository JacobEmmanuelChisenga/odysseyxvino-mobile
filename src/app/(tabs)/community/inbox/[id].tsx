import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/ui/screen-header';
import { RemoteImage } from '@/components/ui/remote-image';
import { AppIcon } from '@/components/ui/app-icon';
import { Brand } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { storageUrl } from '@/lib/media';
import { useRefreshOnAppActive } from '@/hooks/use-refresh-on-app-active';
import { addInboxNotificationListener } from '@/lib/push-notifications';
import { inboxApi } from '@/services/api';
import type { InboxMessage } from '@/services/api/types';

export default function InboxConversationScreen() {
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const { user } = useAuth();
  const conversationId = Number(id);
  const [messages, setMessages] = useState<InboxMessage[]>([]);
  const [body, setBody] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const listRef = useRef<FlatList<InboxMessage>>(null);

  const canSend = Boolean(body.trim() || imageUri);

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      const res = await inboxApi.messages(conversationId);
      setMessages(res.data ?? []);
    } finally {
      if (!quiet) setLoading(false);
    }
  }, [conversationId]);

  useEffect(() => {
    load();
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      load(true);
      return undefined;
    }, [load]),
  );

  useRefreshOnAppActive(useCallback(() => load(true), [load]));

  useEffect(() => {
    const remove = addInboxNotificationListener(() => load(true));
    return () => remove();
  }, [load]);

  async function pickImage() {
    try {
      const ImagePicker = await import('expo-image-picker');
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission needed', 'Allow photo access to share what you are drinking.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.85,
      });
      if (!result.canceled && result.assets[0]?.uri) {
        setImageUri(result.assets[0].uri);
      }
    } catch {
      Alert.alert('Photos unavailable', 'Image picker is not available on this build yet.');
    }
  }

  async function send() {
    if (!canSend) return;
    setSending(true);
    try {
      const res = await inboxApi.send(
        conversationId,
        body.trim() || undefined,
        imageUri ?? undefined,
      );
      setMessages((current) => [...current, res.data]);
      setBody('');
      setImageUri(null);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    } catch {
      Alert.alert('Could not send', 'Try again in a moment.');
    } finally {
      setSending(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={name ?? 'Message'} subtitle="Private chat" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {loading ? (
          <ActivityIndicator color={Brand.primary} style={{ marginTop: 40 }} />
        ) : (
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.list}
            onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
            ListEmptyComponent={
              <Text style={styles.empty}>
                Say hello or share a photo of what you&apos;re drinking.
              </Text>
            }
            renderItem={({ item }) => {
              const mine = item.author?.id === user?.id;
              const imageUrl = storageUrl(item.image_path);
              return (
                <View style={[styles.bubble, mine && styles.bubbleMine]}>
                  {!mine ? (
                    <Text style={styles.author}>
                      {item.author?.display_name ?? 'Member'}
                    </Text>
                  ) : null}
                  {imageUrl ? (
                    <RemoteImage uri={imageUrl} style={styles.messageImage} contentFit="cover" />
                  ) : null}
                  {item.body ? (
                    <Text style={[styles.body, mine && styles.bodyMine]}>{item.body}</Text>
                  ) : null}
                </View>
              );
            }}
          />
        )}

        <View style={styles.composer}>
          {imageUri ? (
            <View style={styles.previewWrap}>
              <Image source={{ uri: imageUri }} style={styles.previewImage} />
              <Pressable onPress={() => setImageUri(null)}>
                <Text style={styles.removePhoto}>Remove photo</Text>
              </Pressable>
            </View>
          ) : null}
          <View style={styles.composerRow}>
            <Pressable style={styles.attachBtn} onPress={pickImage} hitSlop={8}>
              <AppIcon name="wine" size={20} color={Brand.primary} />
            </Pressable>
            <TextInput
              value={body}
              onChangeText={setBody}
              placeholder="Type a message or share your wine…"
              placeholderTextColor={Brand.muted}
              style={styles.input}
              multiline
            />
            <Pressable
              onPress={send}
              disabled={sending || !canSend}
              style={[styles.sendBtn, (!canSend || sending) && styles.sendBtnDisabled]}
            >
              {sending ? (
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
  list: {
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.two,
    gap: 8,
    flexGrow: 1,
  },
  empty: {
    textAlign: 'center',
    color: Brand.muted,
    marginTop: Spacing.four,
    fontSize: 14,
    lineHeight: 20,
    paddingHorizontal: Spacing.two,
  },
  bubble: {
    backgroundColor: Brand.white,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: Brand.border,
    maxWidth: '88%',
    gap: 8,
  },
  bubbleMine: {
    alignSelf: 'flex-end',
    backgroundColor: Brand.primary,
    borderColor: Brand.primary,
  },
  messageImage: {
    width: 220,
    height: 180,
    borderRadius: 12,
    backgroundColor: Brand.creamDark,
  },
  author: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.muted,
    marginBottom: 4,
  },
  body: {
    fontSize: 15,
    lineHeight: 20,
    color: Brand.charcoal,
  },
  bodyMine: {
    color: Brand.white,
  },
  composer: {
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
    borderTopWidth: 1,
    borderTopColor: Brand.border,
    backgroundColor: Brand.white,
    gap: 8,
  },
  previewWrap: {
    gap: 6,
  },
  previewImage: {
    width: 88,
    height: 88,
    borderRadius: 12,
    backgroundColor: Brand.creamDark,
  },
  removePhoto: {
    color: Brand.primary,
    fontWeight: '700',
    fontSize: 13,
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  attachBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Brand.cream,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Brand.border,
  },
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
