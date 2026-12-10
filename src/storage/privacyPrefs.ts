import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'lm100.privacy.hidePartnerName';

/**
 * Default is show partner names (false).
 * Once the user toggles, the choice is stored and reused next launch.
 */
export async function getHidePartnerName(): Promise<boolean> {
  const raw = await AsyncStorage.getItem(KEY);
  if (raw == null) {
    return false;
  }
  return raw === '1';
}

export async function setHidePartnerName(value: boolean): Promise<void> {
  await AsyncStorage.setItem(KEY, value ? '1' : '0');
}
