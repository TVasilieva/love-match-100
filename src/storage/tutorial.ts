import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'lm100.tutorial.v3';

export async function shouldShowHowToPlay(): Promise<boolean> {
  return (await AsyncStorage.getItem(KEY)) !== '1';
}

export async function markHowToPlayDone(): Promise<void> {
  await AsyncStorage.setItem(KEY, '1');
}
