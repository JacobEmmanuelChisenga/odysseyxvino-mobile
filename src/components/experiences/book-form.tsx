import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { AppIcon, type AppIconName } from '@/components/ui/app-icon';
import { Brand, CardShadow } from '@/constants/brand';
import { Spacing } from '@/constants/theme';

export function BookFormSection({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      <View style={styles.body}>{children}</View>
    </View>
  );
}

export function BookFormField({
  label,
  icon,
  ...props
}: TextInputProps & {
  label: string;
  icon?: AppIconName;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.inputWrap}>
        {icon ? <AppIcon name={icon} size={18} color={Brand.muted} /> : null}
        <TextInput
          placeholderTextColor={Brand.muted}
          style={[styles.input, props.multiline && styles.inputMultiline]}
          {...props}
        />
      </View>
    </View>
  );
}

export function BookSelectOption({
  title,
  subtitle,
  selected,
  onPress,
  trailing,
}: {
  title: string;
  subtitle?: string;
  selected?: boolean;
  onPress: () => void;
  trailing?: string;
}) {
  return (
    <Pressable onPress={onPress} style={[styles.option, selected && styles.optionSelected]}>
      <View style={styles.optionBody}>
        <Text style={[styles.optionTitle, selected && styles.optionTitleSelected]} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.optionSub} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing ? (
        <Text style={styles.trailing} numberOfLines={1}>
          {trailing}
        </Text>
      ) : null}
      <AppIcon
        name={selected ? 'checkmark-circle' : 'circle'}
        size={22}
        color={selected ? Brand.primary : Brand.muted}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 8,
    marginBottom: Spacing.three,
  },
  header: {
    gap: 2,
    paddingHorizontal: 2,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: Brand.ink,
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: 13,
    color: Brand.muted,
    fontWeight: '500',
  },
  body: {
    backgroundColor: Brand.white,
    borderRadius: 22,
    padding: Spacing.three,
    gap: Spacing.two,
    ...CardShadow,
  },
  field: {
    gap: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: Brand.charcoal,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Brand.cream,
    borderRadius: 14,
    paddingHorizontal: Spacing.three,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: Brand.ink,
    paddingVertical: 14,
    fontWeight: '600',
  },
  inputMultiline: {
    minHeight: 88,
    textAlignVertical: 'top',
    paddingTop: 14,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.two,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Brand.border,
    backgroundColor: Brand.cream,
  },
  optionSelected: {
    borderColor: Brand.primary,
    backgroundColor: '#FDF8F9',
  },
  optionBody: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  optionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: Brand.ink,
  },
  optionTitleSelected: {
    fontWeight: '700',
    color: Brand.primary,
  },
  optionSub: {
    fontSize: 13,
    color: Brand.muted,
    lineHeight: 18,
  },
  trailing: {
    maxWidth: 92,
    fontSize: 12,
    fontWeight: '700',
    color: Brand.primary,
    textAlign: 'right',
  },
});
