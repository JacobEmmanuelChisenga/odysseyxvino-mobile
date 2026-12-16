import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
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
import { BookDateField } from '@/components/experiences/book-date-time-fields';
import { Brand, ErrorText, Field, PrimaryButton } from '@/components/ui/forms';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import {
  authErrorMessage,
  authFieldErrors,
  validateRegister,
  yearsAgo,
  type AuthFieldErrors,
} from '@/lib/auth-errors';
import { href } from '@/lib/href';
import { LegalConsentRow } from '@/components/legal/legal-consent-row';
import { authApi, legalApi } from '@/services/api';

const OTP_ENABLED = process.env.EXPO_PUBLIC_OTP_ENABLED !== 'false';

export default function RegisterScreen() {
  const { register } = useAuth();
  const [step, setStep] = useState<'details' | 'otp'>('details');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [nickname, setNickname] = useState('');
  const [pin, setPin] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<AuthFieldErrors>({});
  const [loading, setLoading] = useState(false);
  const [legalAccepted, setLegalAccepted] = useState(false);
  const [legalVersions, setLegalVersions] = useState<{ terms: string; privacy: string } | null>(null);

  const maxDob = useMemo(() => yearsAgo(18), []);
  const minDob = useMemo(() => yearsAgo(100), []);

  useEffect(() => {
    legalApi.summary().then((res) => {
      setLegalVersions({
        terms: res.legal.terms_version,
        privacy: res.legal.privacy_version,
      });
    }).catch(() => undefined);
  }, []);

  function clearField(key: keyof AuthFieldErrors) {
    setFieldErrors((current) => ({ ...current, [key]: undefined }));
  }

  function validateDetails(otpRequired = false) {
    const nextErrors = validateRegister({
      name,
      phone: phone.trim(),
      pin: pin.trim(),
      dateOfBirth: dob,
      otp: otp.trim(),
      otpRequired,
    });
    setFieldErrors(nextErrors);
    return nextErrors;
  }

  async function requestOtp() {
    setError(null);
    setInfo(null);
    const nextErrors = validateDetails(false);
    if (Object.values(nextErrors).some(Boolean)) {
      setError('Please fix the highlighted fields and try again.');
      return;
    }
    if (!legalAccepted) {
      setError('Please accept the Terms of Service and Privacy Policy to continue.');
      return;
    }

    setLoading(true);
    try {
      await authApi.requestOtp(phone.trim());
      setStep('otp');
      setInfo(`We sent a code to ${phone.trim()}.`);
    } catch (e) {
      setFieldErrors(authFieldErrors(e));
      setError(authErrorMessage(e, 'Could not send a verification code. Try again.'));
    } finally {
      setLoading(false);
    }
  }

  async function completeRegister() {
    setError(null);
    setInfo(null);
    const nextErrors = validateDetails(OTP_ENABLED && step === 'otp');
    if (Object.values(nextErrors).some(Boolean)) {
      setError('Please fix the highlighted fields and try again.');
      if (nextErrors.otp) setStep('otp');
      return;
    }
    if (!legalAccepted) {
      setError('Please accept the Terms of Service and Privacy Policy to create an account.');
      setStep('details');
      return;
    }

    setLoading(true);
    try {
      await register({
        phone: phone.trim(),
        ...(OTP_ENABLED ? { otp: otp.trim() } : {}),
        pin: pin.trim(),
        pin_confirmation: pin.trim(),
        name: name.trim(),
        date_of_birth: dob,
        chat_nickname: nickname.trim() || undefined,
        accept_terms: true,
        accept_privacy: true,
        terms_version: legalVersions?.terms,
        privacy_version: legalVersions?.privacy,
      });
      router.replace(href('/(tabs)'));
    } catch (e) {
      const apiFields = authFieldErrors(e);
      setFieldErrors(apiFields);
      if (apiFields.otp) setStep('otp');
      setError(authErrorMessage(e, 'Could not create your account. Please try again.'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthAmbient>
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="Create account"
        onBack={() => {
          if (step === 'otp') {
            setStep('details');
            setInfo(null);
            return;
          }
          if (router.canGoBack()) router.back();
          else router.replace(href('/(auth)/welcome'));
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
            showTagline
            title={step === 'otp' ? 'Verify your number' : 'Join Odyssey X Vino'}
            subtitle={
              step === 'otp'
                ? 'Enter the one-time code to finish setting up your account.'
                : 'Create your account to shop wines and book experiences. You must be 18+.'
            }
          />

          {OTP_ENABLED ? (
            <AuthStepPills steps={['Details', 'Verify']} activeIndex={step === 'details' ? 0 : 1} />
          ) : null}

          <AuthFormCard>
            <ErrorText message={error} />
            {info ? (
              <View style={styles.infoBanner}>
                <Text style={styles.infoText}>{info}</Text>
              </View>
            ) : null}

            {step === 'details' ? (
              <>
                <Field
                  label="Full name"
                  icon="person"
                  value={name}
                  onChangeText={(value) => {
                    setName(value);
                    clearField('name');
                  }}
                  placeholder="Your name"
                  error={fieldErrors.name}
                  autoComplete="name"
                />
                <Field
                  label="Phone number"
                  icon="phone"
                  value={phone}
                  onChangeText={(value) => {
                    setPhone(value);
                    clearField('phone');
                  }}
                  keyboardType="phone-pad"
                  placeholder="26097XXXXXX"
                  error={fieldErrors.phone}
                />
                <View style={styles.dateField}>
                  <BookDateField
                    label="Date of birth"
                    value={dob}
                    onChange={(value) => {
                      setDob(value);
                      clearField('date_of_birth');
                    }}
                    minimumDate={minDob}
                    maximumDate={maxDob}
                    yearFirst
                  />
                  {fieldErrors.date_of_birth ? (
                    <Text style={styles.fieldError}>{fieldErrors.date_of_birth}</Text>
                  ) : (
                    <Text style={styles.hint}>
                      You must be 18 or older. Choose year, then month and day.
                    </Text>
                  )}
                </View>
                <Field
                  label="Chat nickname (optional)"
                  icon="message"
                  value={nickname}
                  onChangeText={setNickname}
                  placeholder="How you appear in community"
                />
                <Field
                  label="Create PIN"
                  icon="lock"
                  value={pin}
                  onChangeText={(value) => {
                    setPin(value.replace(/\D+/g, '').slice(0, 6));
                    clearField('pin');
                  }}
                  keyboardType="number-pad"
                  secureTextEntry
                  maxLength={6}
                  placeholder="4–6 digits"
                  error={fieldErrors.pin}
                />
                <LegalConsentRow
                  checked={legalAccepted}
                  onToggle={() => setLegalAccepted((value) => !value)}
                />
                <PrimaryButton
                  title={OTP_ENABLED ? 'Continue' : 'Create account'}
                  onPress={OTP_ENABLED ? requestOtp : completeRegister}
                  loading={loading}
                />
              </>
            ) : (
              <>
                <Field
                  label="Verification code"
                  value={otp}
                  onChangeText={(value) => {
                    setOtp(value.replace(/\D+/g, ''));
                    clearField('otp');
                  }}
                  keyboardType="number-pad"
                  placeholder="Enter OTP"
                  error={fieldErrors.otp}
                />
                <PrimaryButton title="Create account" onPress={completeRegister} loading={loading} />
                <Pressable onPress={requestOtp} style={styles.resend} disabled={loading}>
                  <Text style={styles.resendText}>Resend code</Text>
                </Pressable>
              </>
            )}
          </AuthFormCard>

          <AuthFooterLinks>
            <Text style={styles.footerHint}>Already have an account?</Text>
            <Pressable onPress={() => router.replace(href('/(auth)/login'))}>
              <Text style={styles.footerLink}>Sign in</Text>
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
  dateField: {
    marginBottom: Spacing.three,
    gap: 6,
  },
  hint: {
    color: Brand.muted,
    fontSize: 12,
    fontWeight: '600',
  },
  fieldError: {
    color: Brand.danger,
    fontSize: 12,
    fontWeight: '600',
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
  resend: {
    alignItems: 'center',
    paddingTop: Spacing.three,
  },
  resendText: {
    color: Brand.primary,
    fontWeight: '700',
    fontSize: 14,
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
