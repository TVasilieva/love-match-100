import AsyncStorage from '@react-native-async-storage/async-storage';
import { DigitCell } from '../engine/matching';

const KEY = 'lm100.game.draft.v1';

export type GameDraft = {
  name: string;
  age: number;
  birthDate: string;
  cells: DigitCell[];
  stage: number;
  columns: number;
  nameWidth?: boolean;
  /** Remaining free hints for this reading. */
  freeHintsLeft?: number;
  /** Remaining free auto-fill-the-sheet runs for this reading. */
  freeAutoStagesLeft?: number;
  updatedAt: string;
};

export async function loadGameDraft(): Promise<GameDraft | null> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw) as GameDraft;
  } catch {
    return null;
  }
}

export async function saveGameDraft(draft: GameDraft): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(draft));
}

export async function clearGameDraft(): Promise<void> {
  await AsyncStorage.removeItem(KEY);
}
