import { Tabs } from 'expo-router';

import { AppTabBar } from '@/components/navigation/app-tab-bar';
import { Brand } from '@/constants/brand';

const hidden = { href: null as null };

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <AppTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Brand.primary,
        tabBarInactiveTintColor: Brand.muted,
        tabBarHideOnKeyboard: true,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="shop" options={{ title: 'Shop' }} />
      <Tabs.Screen name="community" options={{ title: 'Community' }} />
      <Tabs.Screen name="orders" options={{ title: 'Orders' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />

      <Tabs.Screen name="wine/[id]" options={hidden} />
      <Tabs.Screen name="chef/[id]" options={hidden} />
      <Tabs.Screen name="notifications" options={hidden} />
      <Tabs.Screen name="wishlist" options={hidden} />
      <Tabs.Screen name="addresses" options={hidden} />
    </Tabs>
  );
}
