import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'lm100.tutorial.v3';
const SCROLL_COACH_KEY = 'lm100.boardScrollCoach.v2';

export async function shouldShowHowToPlay(): Promise<boolean> {
  return (await AsyncStorage.getItem(KEY)) !== '1';
}

export async function markHowToPlayDone(): Promise<void> {
  await AsyncStorage.setItem(KEY, '1');
}

export async function shouldShowBoardScrollCoach(): Promise<boolean> {
  return (await AsyncStorage.getItem(SCROLL_COACH_KEY)) !== '1';
}

export async function markBoardScrollCoachSeen(): Promise<void> {
  await AsyncStorage.setItem(SCROLL_COACH_KEY, '1');
}
