import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'lm100.whatsNew.lastSeenVersionCode';

export async function getLastSeenVersionCode(): Promise<number> {
  const raw = await AsyncStorage.getItem(KEY);
  const parsed = raw ? Number.parseInt(raw, 10) : 0;
  return Number.isFinite(parsed) ? parsed : 0;
}

export async function setLastSeenVersionCode(versionCode: number): Promise<void> {
  await AsyncStorage.setItem(KEY, String(versionCode));
}