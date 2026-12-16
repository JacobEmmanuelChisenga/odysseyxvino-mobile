import { Stack } from 'expo-router';

import { Brand } from '@/constants/brand';

export default function CommunityLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Brand.cream },
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="create-post" />
      <Stack.Screen name="post/[id]" />
      <Stack.Screen name="user/[id]" />
      <Stack.Screen name="inbox/index" />
      <Stack.Screen name="inbox/[id]" />
      <Stack.Screen name="room/[id]" />
    </Stack>
  );
}
