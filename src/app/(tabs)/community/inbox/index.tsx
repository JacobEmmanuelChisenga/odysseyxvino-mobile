import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { InboxConversationList } from '@/components/community/inbox-conversation-list';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Brand } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { href } from '@/lib/href';
import { inboxApi } from '@/services/api';
import type { InboxConversation } from '@/services/api/types';

export default function InboxScreen() {
  const { token } = useAuth();
  const [items, setItems] = useState<InboxConversation[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await inboxApi.list();
      setItems(res.data ?? []);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      if (!token) {
        router.replace(href('/(auth)/login'));
        return;
      }
      load();
    }, [load, token]),
  );

  const count = items?.length ?? 0;
  const subtitle =
    count === 0
      ? 'Private 1:1 chats'
      : count === 1
        ? '1 conversation'
        : `${count} conversations`;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title="Inbox" subtitle={subtitle} />
      <InboxConversationList items={items ?? []} loading={loading} onRefresh={load} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Brand.cream },
});
