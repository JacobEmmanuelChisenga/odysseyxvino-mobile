import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AddressForm, type AddressFormValues } from '@/components/location/address-form';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Brand } from '@/components/ui/forms';
import { Spacing } from '@/constants/theme';
import { addressApi } from '@/services/api';
import { ApiError, type Address } from '@/services/api/types';

export default function AddressesScreen() {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await addressApi.list();
      setAddresses(res.data ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load();
    }, [load]),
  );

  async function addAddress(values: AddressFormValues) {
    setSaving(true);
    try {
      await addressApi.create({
        label: values.label,
        province: values.province,
        city: values.city,
        area: values.area || undefined,
        address_line: values.address_line,
        latitude: values.latitude,
        longitude: values.longitude,
        formatted_address: values.formatted_address,
        landmark: values.landmark || undefined,
        delivery_instructions: values.delivery_instructions || undefined,
        is_default: values.is_default || addresses.length === 0,
      });
      setShowForm(false);
      await load();
    } catch (e) {
      Alert.alert('Error', e instanceof ApiError ? e.firstError() : 'Could not save address');
    } finally {
      setSaving(false);
    }
  }

  async function setDefault(id: number) {
    try {
      await addressApi.update(id, { is_default: true });
      await load();
    } catch (e) {
      Alert.alert('Error', e instanceof ApiError ? e.firstError() : 'Could not update');
    }
  }

  async function remove(id: number) {
    Alert.alert('Delete address', 'Remove this address?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await addressApi.remove(id);
          await load();
        },
      },
    ]);
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title="Addresses" subtitle="Saved delivery locations" />
      {loading ? (
        <ActivityIndicator color={Brand.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={addresses}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={Brand.primary} />}
          ListHeaderComponent={
            showForm ? (
              <View style={styles.form}>
                <AddressForm submitLabel="Save address" loading={saving} onSubmit={addAddress} />
                <Pressable onPress={() => setShowForm(false)} style={styles.cancelBtn}>
                  <Text style={styles.cancelText}>Cancel</Text>
                </Pressable>
              </View>
            ) : (
              <Pressable style={styles.addBtn} onPress={() => setShowForm(true)}>
                <Text style={styles.addBtnText}>+ Add new address</Text>
              </Pressable>
            )
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>
                {item.label} {item.is_default ? '· Default' : ''}
              </Text>
              <Text style={styles.cardSub}>{item.address_line}</Text>
              <Text style={styles.cardSub}>
                {item.area ? `${item.area}, ` : ''}{item.city}
              </Text>
              {item.delivery_instructions ? (
                <Text style={styles.cardHint}>{item.delivery_instructions}</Text>
              ) : null}
              <View style={styles.actions}>
                {!item.is_default && (
                  <Pressable onPress={() => setDefault(item.id)}>
                    <Text style={styles.action}>Set default</Text>
                  </Pressable>
                )}
                <Pressable onPress={() => remove(item.id)}>
                  <Text style={[styles.action, { color: Brand.danger }]}>Delete</Text>
                </Pressable>
              </View>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Brand.cream },
  list: { padding: Spacing.four, paddingBottom: 100 },
  addBtn: {
    backgroundColor: Brand.primary,
    borderRadius: 14,
    padding: Spacing.three,
    alignItems: 'center',
    marginBottom: Spacing.three,
  },
  addBtnText: { color: Brand.white, fontWeight: '700' },
  form: { marginBottom: Spacing.three },
  cancelBtn: { alignItems: 'center', paddingVertical: Spacing.two },
  cancelText: { color: Brand.muted, fontWeight: '700' },
  card: {
    backgroundColor: Brand.white,
    borderRadius: 16,
    padding: Spacing.three,
    marginBottom: Spacing.two,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  cardTitle: { fontWeight: '700', color: Brand.ink },
  cardSub: { color: Brand.muted, marginTop: 4 },
  cardHint: { color: Brand.charcoal, marginTop: 6, fontSize: 13 },
  actions: { flexDirection: 'row', gap: Spacing.three, marginTop: Spacing.two },
  action: { color: Brand.primary, fontWeight: '600' },
});
