import { Stack } from 'expo-router';

import { Brand } from '@/components/ui/forms';

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Brand.cream },
      }}
    />
  );
}
