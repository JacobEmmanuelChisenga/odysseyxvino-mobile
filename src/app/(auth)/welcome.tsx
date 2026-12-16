import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AuthAmbient,
  AuthFeatureRow,
} from '@/components/auth/auth-shell';
import { VinoLifeLogo } from '@/components/vinolife-logo';
import { PrimaryButton, SecondaryButton } from '@/components/ui/forms';
import { AppQuote, AppTagline, Brand, CardShadow } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { href } from '@/lib/href';

export default function WelcomeScreen() {
  return (
    <AuthAmbient>
      <SafeAreaView style={styles.safe}>
        <View style={styles.hero}>
          <View style={styles.logoFrame}>
            <VinoLifeLogo size={128} fullLockup />
          </View>
          <Text style={styles.tagline}>{AppTagline}</Text>
          <Text style={styles.quote}>{AppQuote}</Text>

          <AuthFeatureRow
            items={[
              { icon: 'wine', label: 'Curated wines' },
              { icon: 'sparkles', label: 'Private dining' },
              { icon: 'box', label: 'Fast delivery' },
            ]}
          />
        </View>

        <View style={styles.actions}>
          <PrimaryButton title="Sign in" onPress={() => router.push(href('/(auth)/login'))} />
          <SecondaryButton
            title="Create account"
            onPress={() => router.push(href('/(auth)/register'))}
          />
          <Text style={styles.legal}>18+ · Wine delivery & experiences in Zambia</Text>
          <View style={styles.legalLinks}>
            <Pressable onPress={() => router.push(href('/legal/terms'))} hitSlop={8}>
              <Text style={styles.legalLink}>Terms of Service</Text>
            </Pressable>
            <Text style={styles.legalDot}>·</Text>
            <Pressable onPress={() => router.push(href('/legal/privacy'))} hitSlop={8}>
              <Text style={styles.legalLink}>Privacy Policy</Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    </AuthAmbient>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.three,
    justifyContent: 'space-between',
  },
  hero: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.two,
    paddingTop: Spacing.four,
  },
  logoFrame: {
    backgroundColor: Brand.white,
    borderRadius: 32,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.four,
    borderWidth: 1,
    borderColor: Brand.border,
    marginBottom: Spacing.two,
    ...CardShadow,
  },
  tagline: {
    fontSize: 12,
    fontWeight: '700',
    color: Brand.primary,
    letterSpacing: 2.4,
    textTransform: 'uppercase',
    marginBottom: Spacing.one,
  },
  quote: {
    fontSize: 17,
    lineHeight: 26,
    color: Brand.muted,
    textAlign: 'center',
    maxWidth: 300,
    marginBottom: Spacing.two,
  },
  actions: {
    gap: Spacing.two,
    paddingBottom: Spacing.two,
  },
  legal: {
    marginTop: Spacing.one,
    textAlign: 'center',
    fontSize: 12,
    color: Brand.muted,
    fontWeight: '500',
  },
  legalLinks: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  legalLink: {
    fontSize: 12,
    fontWeight: '700',
    color: Brand.primary,
  },
  legalDot: {
    color: Brand.muted,
    fontSize: 12,
  },
});
