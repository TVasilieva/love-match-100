import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'lm100.notifications.enabled';

/**
 * Fortune date reminders were removed. Keep this helper so upgrades clear any
 * leftovers that older builds may have scheduled locally.
 */
export async function clearFortuneReminders(): Promise<void> {
  await AsyncStorage.setItem(KEY, '0').catch(() => undefined);
  if (Platform.OS === 'web') {
    return;
  }
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => undefined);
}
