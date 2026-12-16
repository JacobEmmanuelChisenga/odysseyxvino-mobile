import { router } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AuthAmbient,
  AuthFooterLinks,
  AuthFormCard,
  AuthHero,
} from '@/components/auth/auth-shell';
import { Brand, ErrorText, Field, PrimaryButton } from '@/components/ui/forms';
import { BackButton } from '@/components/ui/screen-header';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { authErrorMessage, authFieldErrors, validateLogin, type AuthFieldErrors } from '@/lib/auth-errors';
import { href } from '@/lib/href';

export default function LoginScreen() {
  const { login } = useAuth();
  const [phone, setPhone] = useState('260977888001');
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<AuthFieldErrors>({});
  const [loading, setLoading] = useState(false);

  function updatePhone(value: string) {
    setPhone(value);
    setFieldErrors((current) => ({ ...current, phone: undefined }));
  }

  function updatePin(value: string) {
    setPin(value.replace(/\D+/g, '').slice(0, 6));
    setFieldErrors((current) => ({ ...current, pin: undefined }));
  }

  async function onSubmit() {
    setError(null);
    const nextErrors = validateLogin(phone.trim(), pin.trim());
    setFieldErrors(nextErrors);
    if (nextErrors.phone || nextErrors.pin) {
      setError('Please fix the highlighted fields and try again.');
      return;
    }

    setLoading(true);
    try {
      await login(phone.trim(), pin.trim());
      router.replace(href('/(tabs)'));
    } catch (e) {
      setFieldErrors(authFieldErrors(e));
      setError(authErrorMessage(e, 'Could not sign in. Check your phone number and PIN.'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthAmbient>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.topBar}>
          <BackButton onPress={() => router.replace(href('/(auth)/welcome'))} />
          <Text style={styles.topLabel}>Sign in</Text>
          <View style={styles.topSpacer} />
        </View>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.flex}
        >
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <AuthHero
              showTagline
              title="Welcome back"
              subtitle="Use your phone number and PIN to continue shopping wines and booking experiences."
            />

            <AuthFormCard>
              <ErrorText message={error} />
              <Field
                label="Phone number"
                icon="phone"
                value={phone}
                onChangeText={updatePhone}
                keyboardType="phone-pad"
                autoComplete="tel"
                placeholder="26097XXXXXX"
                error={fieldErrors.phone}
              />
              <Field
                label="PIN"
                icon="lock"
                value={pin}
                onChangeText={updatePin}
                keyboardType="number-pad"
                secureTextEntry
                maxLength={6}
                placeholder="4–6 digit PIN"
                error={fieldErrors.pin}
              />
              <Pressable
                onPress={() => router.push(href('/(auth)/forgot-pin'))}
                style={styles.forgotRow}
              >
                <Text style={styles.forgotText}>Forgot PIN?</Text>
              </Pressable>
              <PrimaryButton title="Sign in" onPress={onSubmit} loading={loading} />
            </AuthFormCard>

            <AuthFooterLinks>
              <Text style={styles.footerHint}>New to Odyssey X Vino?</Text>
              <Pressable onPress={() => router.push(href('/(auth)/register'))}>
                <Text style={styles.footerLink}>Create an account</Text>
              </Pressable>
            </AuthFooterLinks>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </AuthAmbient>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.one,
  },
  topLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: Brand.ink,
  },
  topSpacer: { width: 42 },
  content: {
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.six,
    paddingTop: Spacing.two,
  },
  forgotRow: {
    alignSelf: 'flex-end',
    marginTop: -Spacing.two,
    marginBottom: Spacing.three,
  },
  forgotText: {
    color: Brand.primary,
    fontWeight: '700',
    fontSize: 13,
  },
  footerHint: {
    color: Brand.muted,
    fontSize: 14,
  },
  footerLink: {
    color: Brand.primary,
    fontWeight: '700',
    fontSize: 15,
  },
});
