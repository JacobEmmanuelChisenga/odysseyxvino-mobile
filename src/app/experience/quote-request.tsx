import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BookDateField } from '@/components/experiences/book-date-time-fields';
import { BookFormSection } from '@/components/experiences/book-form';
import { ScreenHeader } from '@/components/ui/screen-header';
import { ErrorText, Field, PrimaryButton } from '@/components/ui/forms';
import { Brand } from '@/constants/brand';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { toExperiences } from '@/lib/routes';
import { experiencesApi, unwrapResource } from '@/services/api';
import { ApiError, type Package } from '@/services/api/types';

export default function QuoteRequestScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const [pkg, setPkg] = useState<Package | null>(null);
  const [guests, setGuests] = useState('20');
  const [preferredDate, setPreferredDate] = useState('');
  const [location, setLocation] = useState('');
  const [budgetRange, setBudgetRange] = useState('');
  const [requirements, setRequirements] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const result = await experiencesApi.showPackage(Number(id));
      setPkg(unwrapResource(result as { data: Package } | Package));
      setPreferredDate(new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10));
    })();
  }, [id]);

  async function submit() {
    if (!pkg) return;
    if (!user) {
      setError('Please sign in to request a quote.');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await experiencesApi.createQuoteRequest(pkg.id, {
        guests: Number(guests) || undefined,
        preferred_date: preferredDate || undefined,
        location: location.trim() || undefined,
        budget_range: budgetRange.trim() || undefined,
        requirements: requirements.trim() || undefined,
      });
      setSuccess(res.message);
    } catch (e) {
      setError(e instanceof ApiError ? e.firstError() : 'Could not submit quote request.');
    } finally {
      setLoading(false);
    }
  }

  if (!pkg) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScreenHeader title="Request a quote" />
        <ActivityIndicator color={Brand.primary} style={{ marginTop: 40 }} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title="Request a quote" subtitle={pkg.name} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.intro}>
          Tell us about your event and our team will prepare a custom quotation for you.
        </Text>

        <BookFormSection title="Event details">
          <Field label="Number of guests" value={guests} onChangeText={setGuests} keyboardType="number-pad" />
          <BookDateField
            label="Preferred date"
            value={preferredDate}
            onChange={setPreferredDate}
            minimumDate={new Date()}
          />
          <Field label="Location" value={location} onChangeText={setLocation} placeholder="Venue or area" />
          <Field label="Budget range" value={budgetRange} onChangeText={setBudgetRange} placeholder="Optional" />
          <Field
            label="Requirements"
            value={requirements}
            onChangeText={setRequirements}
            placeholder="Menu style, wine preferences, staffing needs…"
            multiline
          />
        </BookFormSection>

        <ErrorText message={error} />
        {success ? (
          <View style={styles.successBanner}>
            <Text style={styles.successText}>{success}</Text>
          </View>
        ) : null}

        <PrimaryButton
          title={success ? 'Back to experiences' : 'Submit quote request'}
          onPress={() => (success ? router.replace(toExperiences()) : submit())}
          loading={loading}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Brand.cream },
  content: { padding: Spacing.four, gap: Spacing.three, paddingBottom: 60 },
  intro: {
    fontSize: 15,
    lineHeight: 22,
    color: Brand.charcoal,
  },
  successBanner: {
    backgroundColor: '#ECFDF3',
    borderRadius: 14,
    padding: Spacing.three,
  },
  successText: {
    color: Brand.success,
    fontWeight: '600',
    lineHeight: 20,
  },
});
