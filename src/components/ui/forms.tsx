import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewProps,
} from 'react-native';

import { AppIcon, type AppIconName } from '@/components/ui/app-icon';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { Brand as BrandPalette, CardShadow } from '@/constants/brand';

export const Brand = BrandPalette;

export function Screen({ style, ...props }: ViewProps) {
  const theme = useTheme();
  return <View style={[{ flex: 1, backgroundColor: theme.background }, style]} {...props} />;
}

export function Field({
  label,
  error,
  icon,
  ...props
}: TextInputProps & { label: string; error?: string | null; icon?: AppIconName }) {
  const theme = useTheme();
  const invalid = Boolean(error);
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: theme.textSecondary }]}>{label}</Text>
      <View
        style={[
          styles.inputWrap,
          {
            backgroundColor: Brand.creamDark,
            borderColor: invalid ? Brand.danger : Brand.border,
          },
        ]}
      >
        {icon ? (
          <View style={styles.inputIcon}>
            <AppIcon name={icon} size={18} color={invalid ? Brand.danger : Brand.muted} />
          </View>
        ) : null}
        <TextInput
          placeholderTextColor={Brand.muted}
          style={[
            styles.input,
            { color: theme.text, paddingLeft: icon ? 0 : Spacing.three },
          ]}
          {...props}
        />
      </View>
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
}

export function PrimaryButton({
  title,
  onPress,
  loading,
  disabled,
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: Brand.primary,
          opacity: pressed || disabled || loading ? 0.78 : 1,
          transform: [{ scale: pressed ? 0.985 : 1 }],
        },
      ]}>
      {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>{title}</Text>}
    </Pressable>
  );
}

export function SecondaryButton({
  title,
  onPress,
}: {
  title: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.secondaryButton,
        { opacity: pressed ? 0.75 : 1, backgroundColor: pressed ? Brand.creamDark : Brand.white },
      ]}
    >
      <Text style={[styles.secondaryText, { color: Brand.primary }]}>{title}</Text>
    </Pressable>
  );
}

export function ErrorText({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <View style={styles.errorBanner}>
      <Text style={styles.error}>{message}</Text>
    </View>
  );
}

export function Money({ amount, currency = 'ZMW' }: { amount: number; currency?: string }) {
  return (
    <Text style={{ fontWeight: '700', color: Brand.primary }}>
      {currency} {Number(amount).toFixed(2)}
    </Text>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: Spacing.one,
    marginBottom: Spacing.three,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 16,
    minHeight: 54,
  },
  inputIcon: {
    paddingLeft: Spacing.three,
    paddingRight: 10,
  },
  input: {
    flex: 1,
    paddingHorizontal: Spacing.three,
    paddingVertical: 15,
    fontSize: 16,
    fontWeight: '500',
  },
  button: {
    borderRadius: 18,
    paddingVertical: 17,
    alignItems: 'center',
    justifyContent: 'center',
    ...CardShadow,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  secondaryButton: {
    paddingVertical: 15,
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: Brand.border,
  },
  secondaryText: {
    fontSize: 15,
    fontWeight: '700',
  },
  errorBanner: {
    backgroundColor: '#FDECEC',
    borderRadius: 14,
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
    marginBottom: Spacing.three,
    borderWidth: 1,
    borderColor: '#F5C6C2',
  },
  error: {
    color: Brand.danger,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
    marginBottom: 0,
  },
  fieldError: {
    color: Brand.danger,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
});
