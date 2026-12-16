import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const SPLASH_KEY = 'odyssey_xvino_splash_seen';
const AGE_KEY = 'odyssey_xvino_age_verified';

async function read(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    return localStorage.getItem(key);
  }
  return SecureStore.getItemAsync(key);
}

async function write(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    localStorage.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function remove(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    localStorage.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export async function hasSeenSplash(): Promise<boolean> {
  return (await read(SPLASH_KEY)) === '1';
}

export async function markSplashSeen(): Promise<void> {
  await write(SPLASH_KEY, '1');
}

export async function hasVerifiedAge(): Promise<boolean> {
  return (await read(AGE_KEY)) === '1';
}

export async function markAgeVerified(): Promise<void> {
  await write(AGE_KEY, '1');
}

export async function clearOnboardingFlags(): Promise<void> {
  await remove(SPLASH_KEY);
  await remove(AGE_KEY);
}
