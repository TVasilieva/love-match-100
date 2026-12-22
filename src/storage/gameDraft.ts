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
  /** Pair count when this stage started, so the progress bar can survive a reload. */
  sheetPairsStart?: number;
  /** Remaining free hints for this reading. */
  freeHintsLeft?: number;
  /** Remaining free auto-fill-the-sheet runs for this reading. */
  freeAutoStagesLeft?: number;
  updatedAt: string;
};

/** Synchronous in-memory mirror so resuming a reading renders immediately without waiting for AsyncStorage. */
let cachedDraft: GameDraft | null | undefined = undefined;

export function peekGameDraft(): GameDraft | null | undefined {
  return cachedDraft;
}

export async function loadGameDraft(): Promise<GameDraft | null> {
  if (cachedDraft !== undefined) {
    return cachedDraft;
  }
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) {
    cachedDraft = null;
    return null;
  }
  try {
    cachedDraft = JSON.parse(raw) as GameDraft;
    return cachedDraft;
  } catch {
    cachedDraft = null;
    return null;
  }
}

export async function saveGameDraft(draft: GameDraft): Promise<void> {
  cachedDraft = draft;
  await AsyncStorage.setItem(KEY, JSON.stringify(draft));
}

export async function clearGameDraft(): Promise<void> {
  cachedDraft = null;
  await AsyncStorage.removeItem(KEY);
}
