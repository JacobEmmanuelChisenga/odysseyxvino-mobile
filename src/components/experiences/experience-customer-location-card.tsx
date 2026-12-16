import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/components/ui/app-icon';
import { Brand } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { BookFormField, BookSelectOption } from '@/components/experiences/book-form';
import { href } from '@/lib/href';
import type { Address } from '@/services/api/types';
import { router } from 'expo-router';

export function ExperienceCustomerLocationFields({
  addresses,
  addressId,
  onSelectAddress,
  locationNotes,
  onChangeLocationNotes,
}: {
  addresses: Address[];
  addressId?: number;
  onSelectAddress: (id: number) => void;
  locationNotes: string;
  onChangeLocationNotes: (value: string) => void;
}) {
  return (
    <>
      <Text style={styles.lead}>
        We come to you. Pick a saved address or describe the area so our team can confirm travel.
      </Text>
      {addresses.length > 0 ? (
        <View style={styles.optionList}>
          {addresses.map((address) => (
            <BookSelectOption
              key={address.id}
              title={address.label}
              subtitle={address.address_line}
              selected={addressId === address.id}
              onPress={() => onSelectAddress(address.id)}
            />
          ))}
        </View>
      ) : (
        <View style={styles.emptyAddresses}>
          <Text style={styles.emptyText}>No saved addresses yet.</Text>
          <Pressable onPress={() => router.push(href('/addresses'))} style={styles.addBtn}>
            <Text style={styles.addBtnText}>Add an address</Text>
            <AppIcon name="chevron-right" size={16} color={Brand.primary} />
          </Pressable>
        </View>
      )}
      <BookFormField
        label="Area / venue notes"
        icon="location"
        value={locationNotes}
        onChangeText={onChangeLocationNotes}
        placeholder="e.g. Home in Kabulonga, or office event space"
      />
    </>
  );
}

const styles = StyleSheet.create({
  lead: {
    fontSize: 13,
    lineHeight: 19,
    color: Brand.muted,
    fontWeight: '500',
    marginBottom: Spacing.two,
  },
  optionList: {
    gap: Spacing.two,
    marginBottom: Spacing.two,
  },
  emptyAddresses: {
    backgroundColor: Brand.cream,
    borderRadius: 14,
    padding: Spacing.three,
    marginBottom: Spacing.two,
    gap: Spacing.two,
  },
  emptyText: {
    fontSize: 13,
    color: Brand.muted,
    fontWeight: '600',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  addBtnText: {
    color: Brand.primary,
    fontWeight: '700',
    fontSize: 14,
  },
});