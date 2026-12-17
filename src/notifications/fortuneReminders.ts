import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'lm100.notifications.enabled';

/**
 * Fortune date reminders were removed. Keep this helper so upgrades clear any
 * leftovers that older builds may have scheduled locally.
 * Native notification APIs are loaded lazily — a hard import of expo-notifications
 * has crashed cold start on some Android devices.
 */
export async function clearFortuneReminders(): Promise<void> {
  await AsyncStorage.setItem(KEY, '0').catch(() => undefined);
  if (Platform.OS === 'web') {
    return;
  }
  try {
    const Notifications = await import('expo-notifications');
    await Notifications.cancelAllScheduledNotificationsAsync().catch(() => undefined);
  } catch {
    /* module unavailable or native crash risk — ignore */
  }
}
