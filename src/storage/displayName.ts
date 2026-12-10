import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'lm100.displayName';

export async function getDisplayName(): Promise<string> {
  const raw = await AsyncStorage.getItem(KEY);
  return raw?.trim() ?? '';
}

export async function setDisplayName(name: string): Promise<void> {
  const trimmed = name.trim();
  if (!trimmed) {
    await AsyncStorage.removeItem(KEY);
    return;
  }
  await AsyncStorage.setItem(KEY, trimmed);
}
