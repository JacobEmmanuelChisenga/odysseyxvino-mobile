import { router } from 'expo-router';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthAmbient } from '@/components/auth/auth-shell';
import { PrimaryButton, SecondaryButton } from '@/components/ui/forms';
import { AppIcon } from '@/components/ui/app-icon';
import { VinoLifeLogo } from '@/components/vinolife-logo';
import { Brand, CardShadow } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { href } from '@/lib/href';
import { markAgeVerified } from '@/lib/onboarding';

export default function AgeVerificationScreen() {
  async function onConfirm() {
    await markAgeVerified();
    router.replace(href('/(auth)/welcome'));
  }

  function onExit() {
    Alert.alert(
      'Age requirement',
      'You must be 18 or older to use Odyssey X Vino.',
    );
  }

  return (
    <AuthAmbient>
      <SafeAreaView style={styles.safe}>
        <View style={styles.content}>
          <View style={styles.logoFrame}>
            <VinoLifeLogo size={96} fullLockup />
          </View>
          <View style={styles.badge}>
            <AppIcon name="wine" size={18} color={Brand.primary} />
            <Text style={styles.badgeText}>Age verification</Text>
          </View>
          <Text style={styles.question}>Are you 18 years or older?</Text>
          <Text style={styles.note}>
            You must be of legal drinking age to browse wines and book experiences on Odyssey X Vino.
          </Text>
        </View>
        <View style={styles.actions}>
          <PrimaryButton title="Yes, I'm 18+" onPress={onConfirm} />
          <SecondaryButton title="No, exit" onPress={onExit} />
        </View>
      </SafeAreaView>
    </AuthAmbient>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    paddingHorizontal: Spacing.four,
    justifyContent: 'space-between',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.three,
  },
  logoFrame: {
    backgroundColor: Brand.white,
    borderRadius: 28,
    padding: Spacing.three,
    borderWidth: 1,
    borderColor: Brand.border,
    marginBottom: Spacing.one,
    ...CardShadow,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(155, 1, 29, 0.08)',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: Brand.primary,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  question: {
    fontSize: 26,
    fontWeight: '700',
    color: Brand.ink,
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  note: {
    fontSize: 15,
    color: Brand.muted,
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 300,
  },
  actions: {
    gap: Spacing.two,
    paddingBottom: Spacing.four,
  },
});
