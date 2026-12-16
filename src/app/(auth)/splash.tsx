import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthAmbient } from '@/components/auth/auth-shell';
import { VinoLifeLogo } from '@/components/vinolife-logo';
import { AppQuote, AppTagline, Brand, CardShadow } from '@/constants/brand';
import { PrimaryButton } from '@/components/ui/forms';
import { Spacing } from '@/constants/theme';
import { href } from '@/lib/href';
import { markSplashSeen } from '@/lib/onboarding';

export default function SplashScreen() {
  async function onContinue() {
    await markSplashSeen();
    router.replace(href('/(auth)/age-verification'));
  }

  return (
    <AuthAmbient>
      <SafeAreaView style={styles.safe}>
        <View style={styles.content}>
          <View style={styles.logoFrame}>
            <VinoLifeLogo size={132} fullLockup />
          </View>
          <Text style={styles.tagline}>{AppTagline}</Text>
          <Text style={styles.quote}>{AppQuote}</Text>
        </View>
        <View style={styles.footer}>
          <PrimaryButton title="Continue" onPress={onContinue} />
        </View>
      </SafeAreaView>
    </AuthAmbient>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    paddingHorizontal: Spacing.four,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
  },
  logoFrame: {
    backgroundColor: Brand.white,
    borderRadius: 36,
    paddingVertical: Spacing.four,
    paddingHorizontal: Spacing.four,
    borderWidth: 1,
    borderColor: Brand.border,
    ...CardShadow,
  },
  tagline: {
    fontSize: 12,
    fontWeight: '700',
    color: Brand.primary,
    letterSpacing: 2.4,
    textTransform: 'uppercase',
  },
  quote: {
    fontSize: 17,
    color: Brand.muted,
    textAlign: 'center',
    maxWidth: 280,
    lineHeight: 26,
  },
  footer: { paddingBottom: Spacing.four },
});
