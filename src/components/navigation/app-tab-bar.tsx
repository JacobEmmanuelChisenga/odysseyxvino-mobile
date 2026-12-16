import type { BottomTabBarProps } from 'expo-router/build/react-navigation/bottom-tabs/types';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon, type AppIconName } from '@/components/ui/app-icon';
import { Brand, CardShadow } from '@/constants/brand';

const MAIN_TABS: { name: string; label: string; icon: AppIconName }[] = [
  { name: 'index', label: 'Home', icon: 'home' },
  { name: 'shop', label: 'Shop', icon: 'shop' },
  { name: 'community', label: 'Community', icon: 'message' },
  { name: 'orders', label: 'Orders', icon: 'orders' },
  { name: 'profile', label: 'Profile', icon: 'profile' },
];

function findTabRoute(routes: BottomTabBarProps['state']['routes'], name: string) {
  return (
    routes.find((route) => route.name === name)
    ?? routes.find((route) => route.name === `${name}/index`)
    ?? routes.find((route) => route.name.startsWith(`${name}/`))
  );
}

export function AppTabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, Platform.OS === 'web' ? 14 : 8);
  const focusedRoute = state.routes[state.index];
  const focusedOptions = focusedRoute ? descriptors[focusedRoute.key]?.options : undefined;
  const barStyle = focusedOptions?.tabBarStyle;
  if (
    barStyle &&
    typeof barStyle === 'object' &&
    'display' in barStyle &&
    barStyle.display === 'none'
  ) {
    return null;
  }

  const focusedName = focusedRoute?.name ?? '';

  return (
    <View style={[styles.wrap, { paddingBottom: bottomPad }]}>
      <View style={styles.bar}>
        {MAIN_TABS.map((tab) => {
          const route = findTabRoute(state.routes, tab.name);
          if (!route) return null;

          const focused =
            focusedRoute?.key === route.key
            || focusedName === tab.name
            || focusedName.startsWith(`${tab.name}/`);

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={tab.label}
              onPress={() => {
                const event = emitter.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!focused && !event.defaultPrevented) {
                  navigateToTab(route.key);
                }
              }}
              style={styles.item}
            >
              <View style={[styles.iconWell, focused && styles.iconWellActive]}>
                <AppIcon
                  name={tab.icon}
                  size={20}
                  color={focused ? Brand.white : Brand.muted}
                />
              </View>
              <Text
                style={[styles.label, focused ? styles.labelActive : styles.labelIdle]}
                numberOfLines={1}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: Brand.cream,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.white,
    borderRadius: 28,
    paddingHorizontal: 6,
    paddingTop: 8,
    paddingBottom: 10,
    ...CardShadow,
    shadowOpacity: 0.1,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: -2 },
    elevation: 12,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  iconWell: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWellActive: {
    backgroundColor: Brand.primary,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    lineHeight: 14,
    marginBottom: 0,
  },
  labelActive: {
    color: Brand.primary,
  },
  labelIdle: {
    color: Brand.muted,
  },
});
