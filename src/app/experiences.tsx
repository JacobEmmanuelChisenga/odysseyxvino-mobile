import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CategoryCircle } from '@/components/home/category-circle';
import { ExperiencePackageCard } from '@/components/experiences/experience-package-card';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Brand } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { experiencePackageRoute } from '@/lib/routes';
import { experiencesApi } from '@/services/api';
import type { Package } from '@/services/api/types';

const FILTERS = [
  { label: 'All', value: undefined, letter: 'A' },
  { label: 'Chef', value: 'chef_experience', letter: 'C' },
  { label: 'Wine', value: 'wine_package', letter: 'W' },
  { label: 'Events', value: 'event_package', letter: 'E' },
];

export default function ExperiencesScreen() {
  const [packages, setPackages] = useState<Package[]>([]);
  const [type, setType] = useState<string | undefined>();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (filterType?: string, isRefresh = false) => {
    setError(null);
    if (!isRefresh) setLoading(true);
    try {
      const res = await experiencesApi.listPackages({ type: filterType });
      setPackages(res.data ?? []);
    } catch {
      setError('Could not reach the API. Is Laravel running?');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load(type);
    }, [load, type]),
  );

  const activeFilter = FILTERS.find((f) => f.value === type) ?? FILTERS[0];

  const listHeader = (
    <View style={styles.listHeader}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {FILTERS.map((f) => (
          <CategoryCircle
            key={f.label}
            label={f.label}
            fallbackLetter={f.letter}
            active={type === f.value}
            onPress={() => setType(f.value)}
          />
        ))}
      </ScrollView>

      <View style={styles.resultsRow}>
        <Text style={styles.resultsTitle}>{activeFilter.label}</Text>
        <Text style={styles.resultsCount}>{packages.length} experiences</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="Experiences"
        subtitle="Find something memorable."
        onBack={() => router.back()}
      />

      {loading && packages.length === 0 ? (
        <ActivityIndicator color={Brand.primary} style={styles.loader} />
      ) : (
        <FlatList
          data={packages}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          ListHeaderComponent={listHeader}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                load(type, true);
              }}
              tintColor={Brand.primary}
            />
          }
          ListEmptyComponent={
            <Text style={styles.empty}>{error ?? 'No experiences available yet.'}</Text>
          }
          renderItem={({ item }) => (
            <ExperiencePackageCard
              package={item}
              onPress={() => router.push(experiencePackageRoute(item.id))}
            />
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Brand.cream },
  loader: { marginTop: 40 },
  list: {
    paddingHorizontal: Spacing.four,
    paddingBottom: 110,
  },
  listHeader: {
    marginBottom: Spacing.two,
  },
  filterRow: {
    gap: Spacing.three,
    paddingRight: Spacing.two,
    marginBottom: Spacing.three,
  },
  resultsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.two,
  },
  resultsTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Brand.ink,
  },
  resultsCount: {
    fontSize: 13,
    color: Brand.muted,
    fontWeight: '600',
  },
  empty: {
    textAlign: 'center',
    color: Brand.muted,
    marginTop: 40,
    paddingHorizontal: Spacing.four,
  },
});