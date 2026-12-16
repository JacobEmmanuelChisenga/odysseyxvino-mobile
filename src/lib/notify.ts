import { Alert, Platform } from 'react-native';

export function notify(
  title: string,
  message?: string,
  onDismiss?: () => void,
): void {
  if (Platform.OS === 'web') {
    const text = message ? `${title}\n${message}` : title;
    globalThis.alert?.(text);
    onDismiss?.();
    return;
  }

  Alert.alert(
    title,
    message,
    onDismiss ? [{ text: 'OK', onPress: onDismiss }] : undefined,
  );
}
