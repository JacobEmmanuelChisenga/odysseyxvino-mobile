import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Device from 'expo-device';
import { requireOptionalNativeModule } from 'expo-modules-core';
import { Platform } from 'react-native';

import { pushApi } from '@/services/api';

type NotificationsModule = typeof import('expo-notifications');

let notificationsModule: NotificationsModule | null | undefined;
let handlerConfigured = false;

/**
 * Expo Go on Android (SDK 53+) cannot load expo-notifications (ExpoTopicSubscriptionModule).
 * Avoid importing the package there so the rest of the app can boot.
 */
export function isPushEnvironmentSupported(): boolean {
  if (Platform.OS === 'web' || !Device.isDevice) {
    return false;
  }

  const inExpoGo =
    Constants.appOwnership === 'expo' ||
    Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

  if (inExpoGo && Platform.OS === 'android') {
    return false;
  }

  // expo-notifications barrel imports TopicSubscription on Android; missing in Expo Go.
  if (Platform.OS === 'android' && !requireOptionalNativeModule('ExpoTopicSubscriptionModule')) {
    return false;
  }

  return true;
}

async function loadNotifications(): Promise<NotificationsModule | null> {
  if (!isPushEnvironmentSupported()) {
    return null;
  }

  if (notificationsModule !== undefined) {
    return notificationsModule;
  }

  try {
    notificationsModule = await import('expo-notifications');

    if (!handlerConfigured) {
      notificationsModule.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: true,
          shouldSetBadge: true,
        }),
      });
      handlerConfigured = true;
    }

    return notificationsModule;
  } catch {
    notificationsModule = null;
    return null;
  }
}

export async function registerPushNotifications(): Promise<void> {
  const Notifications = await loadNotifications();
  if (!Notifications) {
    return;
  }

  const { status: existing } = await Notifications.getPermissionsAsync();
  let finalStatus = existing;
  if (existing !== 'granted') {
    const requested = await Notifications.requestPermissionsAsync();
    finalStatus = requested.status;
  }
  if (finalStatus !== 'granted') {
    return;
  }

  const token = await Notifications.getExpoPushTokenAsync();
  await pushApi.register(token.data, Platform.OS);
}

export async function unregisterPushNotifications(): Promise<void> {
  const Notifications = await loadNotifications();
  if (!Notifications) {
    return;
  }

  try {
    const token = await Notifications.getExpoPushTokenAsync();
    await pushApi.unregister(token.data);
  } catch {
    // ignore when token unavailable
  }
}

export function addInboxNotificationListener(onRefresh: () => void): () => void {
  if (!isPushEnvironmentSupported()) {
    return () => undefined;
  }

  let cancelled = false;
  let cleanup: (() => void) | undefined;

  void loadNotifications().then((Notifications) => {
    if (cancelled || !Notifications) {
      return;
    }

    const received = Notifications.addNotificationReceivedListener((notification) => {
      const data = notification.request.content.data as { type?: string };
      if (data?.type === 'inbox_message') {
        onRefresh();
      }
    });

    const response = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as { type?: string };
      if (data?.type === 'inbox_message') {
        onRefresh();
      }
    });

    cleanup = () => {
      received.remove();
      response.remove();
    };
  });

  return () => {
    cancelled = true;
    cleanup?.();
  };
}