import { StyleSheet, Text, View } from 'react-native';

import { AppIcon, type AppIconName } from '@/components/ui/app-icon';
import { Brand } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import type { Package } from '@/services/api/types';

type IncludedItem = NonNullable<Package['included_items']>[number];

function iconForType(type: string): AppIconName {
  switch (type) {
    case 'wine':
      return 'wine';
    case 'menu':
      return 'box';
    case 'chef_service':
      return 'person';
    case 'addon':
      return 'sparkles';
    default:
      return 'checkmark';
  }
}

function noteForType(type: string): string | null {
  if (type === 'chef_service') {
    return 'Matched and confirmed by Odyssey X Vino after you book';
  }

  return null;
}

export function IncludedItemsList({ items }: { items: IncludedItem[] }) {
  return (
    <View style={styles.list}>
      {items.map((item, index) => {
        const note = noteForType(item.type);
        const qtySuffix = item.quantity > 1 ? ` × ${item.quantity}` : '';

        return (
          <View
            key={item.id}
            style={[styles.row, index < items.length - 1 && styles.rowBorder]}
          >
            <View style={[styles.iconCircle, item.type === 'chef_service' && styles.iconChef]}>
              <AppIcon name={iconForType(item.type)} size={16} color={Brand.primary} />
            </View>
            <View style={styles.copy}>
              <Text style={styles.label}>
                {item.label}
                {qtySuffix}
              </Text>
              {note ? <Text style={styles.note}>{note}</Text> : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 0,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
    paddingVertical: Spacing.two,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Brand.border,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Brand.cream,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  iconChef: {
    backgroundColor: 'rgba(155, 1, 29, 0.08)',
  },
  copy: {
    flex: 1,
    gap: 4,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: Brand.ink,
    lineHeight: 22,
  },
  note: {
    fontSize: 13,
    color: Brand.muted,
    lineHeight: 19,
  },
});