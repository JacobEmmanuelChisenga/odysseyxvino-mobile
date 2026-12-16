import type { ReactNode } from 'react';
import { Children, isValidElement, cloneElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppIcon, type AppIconName } from '@/components/ui/app-icon';
import { Brand } from '@/constants/brand';
import { Spacing } from '@/constants/theme';

export function ProfileMenuItem({
  label,
  icon,
  onPress,
  destructive,
  isLast,
}: {
  label: string;
  icon?: AppIconName;
  onPress: () => void;
  destructive?: boolean;
  isLast?: boolean;
}) {
  return (
    <Pressable onPress={onPress} style={[styles.row, isLast && styles.rowLast]}>
      {icon ? (
        <View style={[styles.iconWrap, destructive && styles.iconWrapDestructive]}>
          <AppIcon
            name={icon}
            size={18}
            color={destructive ? Brand.danger : Brand.primary}
          />
        </View>
      ) : null}
      <Text style={[styles.label, destructive && styles.labelDestructive]}>{label}</Text>
      <AppIcon name="chevron-right" size={18} color={Brand.muted} />
    </Pressable>
  );
}

export function ProfileMenuGroup({ children }: { children: ReactNode }) {
  const count = Children.count(children);
  return (
    <View style={styles.group}>
      {Children.map(children, (child, index) => {
        if (!isValidElement(child)) return child;
        return cloneElement(child, { isLast: index === count - 1 } as { isLast?: boolean });
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    backgroundColor: Brand.white,
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: Spacing.three,
    shadowColor: Brand.ink,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: 14,
    paddingHorizontal: Spacing.three,
    borderBottomWidth: 1,
    borderBottomColor: Brand.border,
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Brand.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapDestructive: {
    backgroundColor: '#FEF2F2',
  },
  label: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: Brand.ink,
  },
  labelDestructive: {
    color: Brand.danger,
  },
});
