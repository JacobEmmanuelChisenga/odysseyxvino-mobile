import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { Brand } from '@/constants/brand';
import { AuthProvider, useAuth } from '@/contexts/auth-context';

SplashScreen.preventAutoHideAsync();

// #region agent log
fetch('http://127.0.0.1:7934/ingest/1c2b8a0b-156b-42ff-b2ee-41681e317cd5',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'443707'},body:JSON.stringify({sessionId:'443707',runId:'post-fix',hypothesisId:'A',location:'_layout.tsx:module',message:'JS bundle started',data:{platform:'native'},timestamp:Date.now()})}).catch(()=>{});
// #endregion

function RootNavigator() {
  const { ready } = useAuth();

  useEffect(() => {
    // #region agent log
    fetch('http://127.0.0.1:7934/ingest/1c2b8a0b-156b-42ff-b2ee-41681e317cd5',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'443707'},body:JSON.stringify({sessionId:'443707',runId:'post-fix',hypothesisId:'A',location:'_layout.tsx:RootNavigator',message:'Auth ready state',data:{ready},timestamp:Date.now()})}).catch(()=>{});
    // #endregion
    if (ready) {
      SplashScreen.hideAsync();
    }
  }, [ready]);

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
