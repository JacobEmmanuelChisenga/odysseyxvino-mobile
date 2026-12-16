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
  AuthStepPills,
} from '@/components/auth/auth-shell';
import { Brand, ErrorText, Field, PrimaryButton } from '@/components/ui/forms';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Spacing } from '@/constants/theme';
import { href } from '@/lib/href';
import { authApi } from '@/services/api';
import { ApiError } from '@/services/api/types';

const OTP_ENABLED = process.env.EXPO_PUBLIC_OTP_ENABLED !== 'false';

export default function ForgotPinScreen() {
  const [step, setStep] = useState<'phone' | 'reset'>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function requestOtp() {
    setLoading(true);
    setError(null);
    setInfo(null);
    try {
      if (OTP_ENABLED) {
        await authApi.requestPinReset(phone.trim());
        setInfo(`Code sent to ${phone.trim()}.`);
      }
      setStep('reset');
    } catch (e) {
      setError(e instanceof ApiError ? e.firstError() : 'Could not send OTP');
    } finally {
      setLoading(false);
    }
  }

  async function resetPin() {
    setLoading(true);
    setError(null);
    try {
      await authApi.resetPin({
        phone: phone.trim(),
        ...(OTP_ENABLED ? { otp: otp.trim() } : {}),
        pin: pin.trim(),
        pin_confirmation: pin.trim(),
      });
      router.replace(href('/(auth)/login'));
    } catch (e) {
      setError(e instanceof ApiError ? e.firstError() : 'Could not reset PIN');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthAmbient>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScreenHeader
          title="Reset PIN"
          onBack={() => {
            if (step === 'reset') {
              setStep('phone');
              setInfo(null);
              return;
            }
            if (router.canGoBack()) router.back();
            else router.replace(href('/(auth)/login'));
          }}
        />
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
              compact
              title="Reset your PIN"
              subtitle={
                step === 'phone'
                  ? OTP_ENABLED
                    ? 'Enter the phone number on your account and we will send a verification code.'
                    : 'Enter the phone number on your account to choose a new PIN.'
                  : OTP_ENABLED
                    ? 'Enter the code and choose a new PIN.'
                    : 'Choose a new PIN for this account.'
              }
            />

            <AuthStepPills steps={['Phone', 'New PIN']} activeIndex={step === 'phone' ? 0 : 1} />

            <AuthFormCard>
              <ErrorText message={error} />
              {info ? (
                <View style={styles.infoBanner}>
                  <Text style={styles.infoText}>{info}</Text>
                </View>
              ) : null}

              {step === 'phone' ? (
                <>
                  <Field
                    label="Phone number"
                    icon="phone"
                    value={phone}
                    onChangeText={setPhone}
                    keyboardType="phone-pad"
                    placeholder="26097XXXXXX"
                  />
                  <PrimaryButton
                    title={OTP_ENABLED ? 'Send code' : 'Continue'}
                    onPress={requestOtp}
                    loading={loading}
                  />
                </>
              ) : (
                <>
                  {OTP_ENABLED ? (
                    <Field
                      label="Verification code"
                      value={otp}
                      onChangeText={setOtp}
                      keyboardType="number-pad"
                    />
                  ) : null}
                  <Field
                    label="New PIN"
                    icon="lock"
                    value={pin}
                    onChangeText={setPin}
                    keyboardType="number-pad"
                    secureTextEntry
                    maxLength={6}
                    placeholder="4–6 digits"
                  />
                  <PrimaryButton title="Save new PIN" onPress={resetPin} loading={loading} />
                </>
              )}
            </AuthFormCard>

            <AuthFooterLinks>
              <Pressable onPress={() => router.replace(href('/(auth)/login'))}>
                <Text style={styles.footerLink}>Back to sign in</Text>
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
  content: {
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.six,
  },
  infoBanner: {
    backgroundColor: '#EEF7F1',
    borderRadius: 14,
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
    marginBottom: Spacing.three,
  },
  infoText: {
    color: Brand.ink,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  footerLink: {
    color: Brand.primary,
    fontWeight: '700',
    fontSize: 15,
  },
});
