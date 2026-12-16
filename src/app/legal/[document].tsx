import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/ui/screen-header';
import { Brand } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { legalApi } from '@/services/api';
import { ApiError } from '@/services/api/types';

function renderLine(line: string, index: number) {
  const trimmed = line.trim();
  if (!trimmed) {
    return <View key={`sp-${index}`} style={{ height: 10 }} />;
  }
  if (trimmed.startsWith('# ')) {
    return (
      <Text key={`h1-${index}`} style={styles.h1}>
        {trimmed.replace(/^#\s+/, '')}
      </Text>
    );
  }
  if (trimmed.startsWith('## ')) {
    return (
      <Text key={`h2-${index}`} style={styles.h2}>
        {trimmed.replace(/^##\s+/, '')}
      </Text>
    );
  }
  if (trimmed.startsWith('- ')) {
    return (
      <Text key={`li-${index}`} style={styles.body}>
        {'\u2022 '}
        {trimmed.replace(/^-\s+/, '')}
      </Text>
    );
  }
  return (
    <Text key={`p-${index}`} style={styles.body}>
      {trimmed.replace(/\*\*(.+?)\*\*/g, '$1')}
    </Text>
  );
}

export default function LegalDocumentScreen() {
  const { document } = useLocalSearchParams<{ document: string }>();
  const [title, setTitle] = useState('Legal');
  const [content, setContent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!document) return;
  (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await legalApi.show(document);
        setTitle(res.document.title);
        setContent(res.document.content);
      } catch (e) {
        setError(e instanceof ApiError ? e.firstError() : 'Could not load document');
      } finally {
        setLoading(false);
      }
    })();
  }, [document]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={title} />
      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator color={Brand.primary} size="large" />
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <Text style={styles.error}>{error}</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {(content ?? '').split('\n').map((line, index) => renderLine(line, index))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Brand.cream },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.four },
  error: { color: Brand.danger, textAlign: 'center', fontSize: 15 },
  content: {
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.six,
    gap: 6,
  },
  h1: {
    fontSize: 22,
    fontWeight: '800',
    color: Brand.ink,
    marginBottom: Spacing.two,
    letterSpacing: -0.3,
  },
  h2: {
    fontSize: 16,
    fontWeight: '700',
    color: Brand.ink,
    marginTop: Spacing.two,
    marginBottom: 4,
  },
  body: {
    fontSize: 14,
    lineHeight: 21,
    color: Brand.ink,
  },
});