import * as Notifications from 'expo-notifications';
import { SchedulableTriggerInputTypes } from 'expo-notifications';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'lm100.notifications.enabled';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function getRemindersEnabled(): Promise<boolean> {
  const raw = await AsyncStorage.getItem(KEY);
  return raw !== '0';
}

export async function setRemindersEnabled(value: boolean): Promise<void> {
  await AsyncStorage.setItem(KEY, value ? '1' : '0');
  if (!value) {
    await Notifications.cancelAllScheduledNotificationsAsync().catch(() => undefined);
  }
}

export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return false;
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) {
    return true;
  }
  const next = await Notifications.requestPermissionsAsync();
  return next.granted;
}

function atLocalMorning(date: Date, hour = 9): Date {
  const next = new Date(date);
  next.setHours(hour, 0, 0, 0);
  return next;
}

export async function scheduleFortuneReminders(input: {
  personName: string;
  fortuneDate: Date;
}): Promise<void> {
  if (Platform.OS === 'web') {
    return;
  }
  const enabled = await getRemindersEnabled();
  if (!enabled) {
    return;
  }
  const granted = await ensureNotificationPermission();
  if (!granted) {
    return;
  }

  const dayOf = atLocalMorning(input.fortuneDate, 9);
  const dayBefore = new Date(dayOf);
  dayBefore.setDate(dayBefore.getDate() - 1);

  const now = Date.now();
  const triggers: { at: Date; title: string; body: string }[] = [];

  if (dayBefore.getTime() > now) {
    triggers.push({
      at: dayBefore,
      title: 'Love Match 100',
      body: `Завтра гадание на ${input.personName}. Открой приложение, когда будет удобно.`,
    });
  }
  if (dayOf.getTime() > now) {
    triggers.push({
      at: dayOf,
      title: 'Love Match 100',
      body: `Сегодня день гадания для ${input.personName}. Загляни, если хочется ответа.`,
    });
  }

  for (const item of triggers) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: item.title,
        body: item.body,
        data: { personName: input.personName },
      },
      trigger: {
        type: SchedulableTriggerInputTypes.DATE,
        date: item.at,
      },
    });
  }
}
