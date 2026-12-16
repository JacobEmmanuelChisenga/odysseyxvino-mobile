import { useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';

import { Brand } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { ScreenHeader } from '@/components/ui/screen-header';
import { communityApi } from '@/services/api';
import { ApiError, type ChatMessage } from '@/services/api/types';

export default function ChatRoomScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await communityApi.messages(Number(id));
      setMessages((res.data ?? []).reverse());
    } catch (e) {
      setError(e instanceof ApiError ? e.firstError() : 'Could not load messages');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load();
    }, [load]),
  );

  async function send() {
    if (!body.trim()) return;
    try {
      await communityApi.postMessage(Number(id), body.trim());
      setBody('');
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.firstError() : 'Send failed');
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title="Chat" />
      {loading ? (
        <ActivityIndicator color={Brand.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={messages}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <View style={styles.bubble}>
              <Text style={styles.author}>{item.user?.chat_nickname ?? item.user?.name ?? 'Member'}</Text>
              <Text style={styles.body}>{item.body}</Text>
            </View>
          )}
        />
      )}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.inputRow}>
          <TextInput
            value={body}
            onChangeText={setBody}
            placeholder="Type a message…"
            style={styles.input}
            placeholderTextColor={Brand.muted}
          />
          <Pressable onPress={send} style={styles.sendBtn}>
            <Text style={styles.sendText}>➤</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Brand.cream },
  list: { padding: Spacing.four, paddingBottom: Spacing.two },
  bubble: {
    backgroundColor: Brand.white,
    borderRadius: 14,
    padding: Spacing.two,
    marginBottom: Spacing.two,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  author: { fontWeight: '700', color: Brand.primary, marginBottom: 4 },
  body: { color: Brand.charcoal, lineHeight: 20 },
  error: { color: Brand.danger, paddingHorizontal: Spacing.four },
  inputRow: {
    flexDirection: 'row',
    padding: Spacing.two,
    gap: Spacing.two,
    borderTopWidth: 1,
    borderTopColor: Brand.border,
    backgroundColor: Brand.white,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: Brand.border,
    borderRadius: 24,
    paddingHorizontal: Spacing.three,
    paddingVertical: 10,
    fontSize: 16,
    color: Brand.ink,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendText: { color: '#fff', fontSize: 18 },
});
