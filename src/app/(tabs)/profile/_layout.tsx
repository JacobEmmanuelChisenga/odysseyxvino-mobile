import { Stack } from 'expo-router';

import { Brand } from '@/constants/brand';

export default function ProfileLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Brand.cream },
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="edit" />
      <Stack.Screen name="delete-account" />
    </Stack>
  );
}
