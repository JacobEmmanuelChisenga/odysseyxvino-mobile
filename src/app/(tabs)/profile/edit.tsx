import { router } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BookDateField } from '@/components/experiences/book-date-time-fields';
import { AppIcon } from '@/components/ui/app-icon';
import { Brand, ErrorText, Field, PrimaryButton } from '@/components/ui/forms';
import { ScreenHeader } from '@/components/ui/screen-header';
import { CardShadow } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { isAtLeastAge, yearsAgo } from '@/lib/auth-errors';
import { profileApi } from '@/services/api';
import { ApiError } from '@/services/api/types';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function formatPhone(phone?: string | null): string {
  if (!phone) return 'Not set';
  if (phone.startsWith('260') && phone.length >= 12) {
    return `+${phone.slice(0, 3)} ${phone.slice(3, 5)} ${phone.slice(5, 8)} ${phone.slice(8)}`;
  }
  return phone;
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'VL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function SectionCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>{title}</Text>
        {subtitle ? <Text style={styles.cardSubtitle}>{subtitle}</Text> : null}
      </View>
      {children}
    </View>
  );
}

export default function EditProfileScreen() {
  const { user, refreshMe } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [nickname, setNickname] = useState(user?.profile?.chat_nickname ?? '');
  const [dob, setDob] = useState(user?.profile?.date_of_birth ?? '');
  const [marketing, setMarketing] = useState(user?.profile?.marketing_consent ?? false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<{ name?: string; email?: string; dob?: string }>({});
  const [loading, setLoading] = useState(false);

  const maxDob = useMemo(() => yearsAgo(18), []);
  const minDob = useMemo(() => yearsAgo(100), []);
  const verified = Boolean(user?.profile?.age_verified);
  const previewName = name.trim() || 'Your name';

  function validate(): boolean {
    const next: { name?: string; email?: string; dob?: string } = {};
    if (!name.trim()) next.name = 'Enter your full name.';
    if (email.trim() && !EMAIL_PATTERN.test(email.trim())) {
      next.email = 'Enter a valid email address.';
    }
    if (dob && !isAtLeastAge(dob, 18)) next.dob = 'You must be at least 18 years old.';
    setFieldError(next);
    return !Object.values(next).some(Boolean);
  }

  async function save() {
    setError(null);
    if (!validate()) {
      setError('Please fix the highlighted fields and try again.');
      return;
    }

    setLoading(true);
    try {
      await profileApi.update({
        name: name.trim(),
        email: email.trim() || null,
        chat_nickname: nickname.trim() || null,
        date_of_birth: dob.trim() || undefined,
        marketing_consent: marketing,
      });
      await refreshMe();
      router.back();
    } catch (e) {
      setError(e instanceof ApiError ? e.firstError() : 'Could not save profile');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title="Edit profile" subtitle="How you appear in Odyssey X Vino" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.identityCard}>
            <View style={styles.identityAccent} />
            <View style={styles.identityBody}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{initials(previewName)}</Text>
              </View>
              <View style={styles.identityCopy}>
                <Text style={styles.identityName} numberOfLines={1}>
                  {previewName}
                </Text>
                {nickname.trim() ? (
                  <Text style={styles.identityNick} numberOfLines={1}>
                    {nickname.trim()}
                  </Text>
                ) : (
                  <Text style={styles.identityHint}>Add a chat nickname</Text>
                )}
                <View style={styles.badgeRow}>
                  {verified ? (
                    <View style={styles.verifiedBadge}>
                      <AppIcon name="checkmark-circle" size={13} color={Brand.success} />
                      <Text style={styles.verifiedText}>Age verified</Text>
                    </View>
                  ) : (
                    <View style={styles.unverifiedBadge}>
                      <AppIcon name="calendar" size={12} color={Brand.primary} />
                      <Text style={styles.unverifiedText}>Confirm date of birth</Text>
                    </View>
                  )}
                </View>
              </View>
            </View>
            <View style={styles.phoneRow}>
              <View style={styles.phoneIcon}>
                <AppIcon name="phone" size={16} color={Brand.primary} />
              </View>
              <View style={styles.phoneCopy}>
                <Text style={styles.phoneLabel}>Phone number</Text>
                <Text style={styles.phoneValue}>{formatPhone(user?.phone)}</Text>
              </View>
              <Text style={styles.locked}>Locked</Text>
            </View>
          </View>

          <ErrorText message={error} />

          <SectionCard title="Personal details" subtitle="Used on orders and your account">
            <Field
              label="Full name"
              value={name}
              onChangeText={(value) => {
                setName(value);
                setFieldError((current) => ({ ...current, name: undefined }));
              }}
              placeholder="Your name"
              autoComplete="name"
              error={fieldError.name}
            />
            <Field
              label="Email"
              value={email}
              onChangeText={(value) => {
                setEmail(value);
                setFieldError((current) => ({ ...current, email: undefined }));
              }}
              placeholder="you@email.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              error={fieldError.email}
            />
            <View style={styles.dateField}>
              <BookDateField
                label="Date of birth"
                value={dob}
                onChange={(value) => {
                  setDob(value);
                  setFieldError((current) => ({ ...current, dob: undefined }));
                }}
                minimumDate={minDob}
                maximumDate={maxDob}
                yearFirst
              />
              {fieldError.dob ? (
                <Text style={styles.fieldError}>{fieldError.dob}</Text>
              ) : (
                <Text style={styles.hint}>Choose year, then month and day. Must be 18 or older.</Text>
              )}
            </View>
          </SectionCard>

          <SectionCard title="Community" subtitle="How other members see you in chat">
            <Field
              label="Chat nickname"
              value={nickname}
              onChangeText={setNickname}
              placeholder="Optional display name"
            />
          </SectionCard>

          <SectionCard title="Preferences">
            <Pressable
              onPress={() => setMarketing((value) => !value)}
              style={styles.toggleRow}
              accessibilityRole="switch"
              accessibilityState={{ checked: marketing }}
            >
              <View style={styles.toggleIcon}>
                <AppIcon name="bell" size={18} color={Brand.primary} />
              </View>
              <View style={styles.toggleCopy}>
                <Text style={styles.toggleTitle}>Offers & updates</Text>
                <Text style={styles.toggleHint}>
                  Hear about tastings, new bottles, and exclusive experiences.
                </Text>
              </View>
              <Switch
                value={marketing}
                onValueChange={setMarketing}
                trackColor={{ false: Brand.border, true: Brand.goldLight }}
                thumbColor={marketing ? Brand.primary : Brand.white}
                ios_backgroundColor={Brand.creamDark}
              />
            </Pressable>
          </SectionCard>

          <PrimaryButton title="Save changes" onPress={save} loading={loading} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Brand.cream },
  flex: { flex: 1 },
  content: {
    paddingHorizontal: Spacing.four,
    paddingBottom: 120,
    gap: Spacing.three,
  },
  identityCard: {
    backgroundColor: Brand.white,
    borderRadius: 24,
    overflow: 'hidden',
    ...CardShadow,
  },
  identityAccent: {
    height: 4,
    backgroundColor: Brand.primary,
  },
  identityBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.four,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: Brand.white,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  identityCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  identityName: {
    fontSize: 22,
    fontWeight: '700',
    color: Brand.ink,
    letterSpacing: -0.4,
  },
  identityNick: {
    fontSize: 14,
    fontWeight: '600',
    color: Brand.primary,
  },
  identityHint: {
    fontSize: 13,
    color: Brand.muted,
    fontWeight: '500',
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  verifiedText: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.success,
  },
  unverifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Brand.cream,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  unverifiedText: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.primary,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: Spacing.three,
    marginBottom: Spacing.three,
    backgroundColor: Brand.cream,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  phoneIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Brand.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  phoneCopy: { flex: 1, minWidth: 0 },
  phoneLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  phoneValue: {
    fontSize: 15,
    fontWeight: '700',
    color: Brand.ink,
    marginTop: 1,
  },
  locked: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.muted,
  },
  card: {
    backgroundColor: Brand.white,
    borderRadius: 22,
    padding: Spacing.four,
    ...CardShadow,
  },
  cardHeader: {
    marginBottom: Spacing.three,
    gap: 2,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Brand.ink,
    letterSpacing: -0.2,
  },
  cardSubtitle: {
    fontSize: 13,
    color: Brand.muted,
    fontWeight: '500',
  },
  dateField: {
    marginBottom: 4,
  },
  hint: {
    marginTop: 8,
    fontSize: 12,
    color: Brand.muted,
    fontWeight: '500',
    lineHeight: 18,
  },
  fieldError: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: '600',
    color: Brand.danger,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  toggleIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Brand.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  toggleTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Brand.ink,
  },
  toggleHint: {
    fontSize: 13,
    color: Brand.muted,
    lineHeight: 18,
  },
});
