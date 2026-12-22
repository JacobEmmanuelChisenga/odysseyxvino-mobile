import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { Brand } from '@/constants/brand';
import { AuthProvider, useAuth } from '@/contexts/auth-context';
import { href } from '@/lib/href';
import {
  addPushNotificationResponseListener,
  preparePushNotifications,
} from '@/lib/push-notifications';
import { orderRoute } from '@/lib/routes';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { ready } = useAuth();

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync();
    }
  }, [ready]);

  useEffect(() => {
    void preparePushNotifications();

    return addPushNotificationResponseListener((data) => {
      if (data.order_id) {
        router.push(orderRoute(data.order_id));
        return;
      }

      if (data.type === 'inbox_message' && data.conversation_id) {
        router.push(href(`/community/inbox/${data.conversation_id}`));
      }
    });
  }, []);

  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Brand.cream }}>
        <ActivityIndicator color={Brand.primary} size="large" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: Brand.cream } }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="cart" />
      <Stack.Screen name="experiences" />
      <Stack.Screen name="my-experiences" />
      <Stack.Screen name="checkout" />
      <Stack.Screen name="order/[id]" />
      <Stack.Screen name="experience-booking/[id]" />
      <Stack.Screen name="experience/book" />
      <Stack.Screen name="legal/[document]" />
      <Stack.Screen name="wine/[id]" />
      <Stack.Screen name="chef/[id]" />
      <Stack.Screen name="addresses" />
      <Stack.Screen name="wishlist" />
      <Stack.Screen name="notifications" />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );
}
