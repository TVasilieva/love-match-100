import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'lm100.privacy.hidePartnerName';

export async function getHidePartnerName(): Promise<boolean> {
  return (await AsyncStorage.getItem(KEY)) === '1';
}

export async function setHidePartnerName(value: boolean): Promise<void> {
  await AsyncStorage.setItem(KEY, value ? '1' : '0');
}
