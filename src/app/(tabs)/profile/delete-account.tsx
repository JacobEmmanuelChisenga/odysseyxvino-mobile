import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/ui/app-icon';
import { ScreenHeader } from '@/components/ui/screen-header';
import { ErrorText, Field, PrimaryButton } from '@/components/ui/forms';
import { Brand } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { href } from '@/lib/href';
import { clearOnboardingFlags } from '@/lib/onboarding';
import { authApi } from '@/services/api';
import { ApiError } from '@/services/api/types';

export default function DeleteAccountScreen() {
  const { logout } = useAuth();
  const [pin, setPin] = useState('');
  const [understand, setUnderstand] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function confirmDelete() {
    if (!understand) {
      setError('Please confirm you understand this action cannot be undone.');
      return;
    }
  if (!pin.trim()) {
      setError('Enter your PIN to confirm.');
      return;
    }

    Alert.alert(
      'Delete account permanently?',
      'Your profile, addresses, and saved preferences will be removed. Order history may be kept in anonymised form for legal records.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            void runDelete();
          },
        },
      ],
    );
  }

  async function runDelete() {
    setLoading(true);
    setError(null);
    try {
      await authApi.deleteAccount({ pin: pin.trim(), confirm: true });
      await logout();
      await clearOnboardingFlags();
      router.replace(href('/(auth)/welcome'));
    } catch (e) {
      setError(e instanceof ApiError ? e.firstError() : 'Could not delete account');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title="Delete account" subtitle="Leave Odyssey X Vino" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <Text style={styles.lead}>
            This permanently closes your customer account. Active deliveries or in-progress experiences
            must finish or be cancelled first.
          </Text>
          <ErrorText message={error} />
          <Field
            label="Confirm with PIN"
            icon="lock"
            value={pin}
            onChangeText={(value) => setPin(value.replace(/\D+/g, '').slice(0, 6))}
            keyboardType="number-pad"
            secureTextEntry
            placeholder="Your sign-in PIN"
          />
          <Pressable
            style={styles.understandRow}
            onPress={() => setUnderstand((value) => !value)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: understand }}
          >
            <View style={[styles.understandBox, understand && styles.understandBoxOn]}>
              {understand ? <AppIcon name="checkmark-circle" size={22} color={Brand.danger} /> : null}
            </View>
            <Text style={styles.understandCopy}>
              I understand my account will be deleted and I will need a new account to shop or book again.
            </Text>
          </Pressable>
          <PrimaryButton title="Delete my account" onPress={confirmDelete} loading={loading} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Brand.cream },
  content: {
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.six,
  },
  card: {
    backgroundColor: Brand.white,
    borderRadius: 20,
    padding: Spacing.four,
    borderWidth: 1,
    borderColor: Brand.border,
    gap: Spacing.two,
  },
  lead: {
    fontSize: 14,
    lineHeight: 20,
    color: Brand.ink,
    marginBottom: Spacing.one,
  },
  understandRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginVertical: Spacing.two,
  },
  understandBox: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: Brand.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  understandBoxOn: {
    borderColor: Brand.danger,
    backgroundColor: '#FFF0F2',
  },
  understandCopy: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: Brand.ink,
    fontWeight: '500',
  },
});