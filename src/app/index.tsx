import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { Brand } from '@/constants/brand';
import { useAuth } from '@/contexts/auth-context';
import { href } from '@/lib/href';
import { hasSeenSplash, hasVerifiedAge } from '@/lib/onboarding';

export default function Index() {
  const { ready, token } = useAuth();
  const [onboardingReady, setOnboardingReady] = useState(false);
  const [splashSeen, setSplashSeen] = useState(false);
  const [ageVerified, setAgeVerified] = useState(false);

  useEffect(() => {
    (async () => {
      setSplashSeen(await hasSeenSplash());
      setAgeVerified(await hasVerifiedAge());
      setOnboardingReady(true);
    })();
  }, []);

  if (!ready || !onboardingReady) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Brand.cream }}>
        <ActivityIndicator color={Brand.primary} />
      </View>
    );
  }

  if (token) {
    return <Redirect href={href('/(tabs)')} />;
  }

  if (!splashSeen) {
    return <Redirect href={href('/(auth)/splash')} />;
  }

  if (!ageVerified) {
    return <Redirect href={href('/(auth)/age-verification')} />;
  }

  return <Redirect href={href('/(auth)/welcome')} />;
}
