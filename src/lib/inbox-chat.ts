import { router } from 'expo-router';
import { Alert } from 'react-native';

import { href } from '@/lib/href';
import { inboxApi } from '@/services/api';
import { ApiError } from '@/services/api/types';

export async function openInboxChat(userId: number, displayName: string): Promise<boolean> {
  try {
    const res = await inboxApi.openWith(userId);
    router.push(
      href(
        `/community/inbox/${res.data.id}?name=${encodeURIComponent(
          res.data.other_user?.display_name ?? displayName,
        )}`,
      ),
    );

    return true;
  } catch (e) {
    Alert.alert(
      'Could not open chat',
      e instanceof ApiError ? e.firstError() : 'Please try again.',
    );

    return false;
  }
}
