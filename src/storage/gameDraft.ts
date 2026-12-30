import AsyncStorage from '@react-native-async-storage/async-storage';
import { DigitCell } from '../engine/matching';

const LEGACY_KEY = 'lm100.game.draft.v1';
const KEY = 'lm100.game.drafts.v2';

export const GAME_DRAFT_LIMIT = 20;
export const ACTIVE_FORTUNES_HOME_INITIAL = 3;
export const ACTIVE_FORTUNES_HOME_LOAD_MORE = 3;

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

export type GameDraftKey = {
  name: string;
  age: number;
  birthDate: string;
};

let cachedDrafts: GameDraft[] | undefined = undefined;

export function sameGameDraft(left: GameDraftKey, right: GameDraftKey): boolean {
  return (
    left.name.trim().toLowerCase() === right.name.trim().toLowerCase() &&
    left.age === right.age &&
    left.birthDate === right.birthDate
  );
}

export function isGameDraft(value: unknown): value is GameDraft {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const draft = value as Partial<GameDraft>;
  return (
    typeof draft.name === 'string' &&
    typeof draft.age === 'number' &&
    typeof draft.birthDate === 'string' &&
    Array.isArray(draft.cells) &&
    draft.cells.length > 0 &&
    typeof draft.stage === 'number' &&
    typeof draft.columns === 'number'
  );
}

function stampDraft(draft: GameDraft): GameDraft {
  return {
    ...draft,
    updatedAt: typeof draft.updatedAt === 'string' && draft.updatedAt ? draft.updatedAt : '',
  };
}

export function normalizeGameDrafts(value: unknown): GameDraft[] {
  const list = Array.isArray(value) ? value : isGameDraft(value) ? [value] : [];
  const unique: GameDraft[] = [];
  list.filter(isGameDraft).forEach((draft) => {
    const next = stampDraft(draft);
    const index = unique.findIndex((item) => sameGameDraft(item, next));
    if (index >= 0) {
      unique[index] = next;
      return;
    }
    unique.push(next);
  });
  return unique.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function upsertGameDraft(
  list: GameDraft[],
  draft: GameDraft,
  limit = GAME_DRAFT_LIMIT,
): GameDraft[] {
  const next = stampDraft(draft);
  const rest = list.filter((item) => !sameGameDraft(item, next));
  return [next, ...rest]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, Math.max(1, limit));
}

export function removeGameDraft(list: GameDraft[], key: GameDraftKey): GameDraft[] {
  return list.filter((item) => !sameGameDraft(item, key));
}

export function findGameDraft(list: GameDraft[], key: GameDraftKey): GameDraft | null {
  return list.find((item) => sameGameDraft(item, key)) ?? null;
}

async function readJson(key: string): Promise<unknown> {
  const raw = await AsyncStorage.getItem(key);
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

async function writeDrafts(list: GameDraft[]): Promise<void> {
  cachedDrafts = list;
  await AsyncStorage.setItem(KEY, JSON.stringify(list));
}

export function peekGameDrafts(): GameDraft[] | undefined {
  return cachedDrafts;
}

export function peekGameDraft(key: GameDraftKey): GameDraft | null | undefined {
  if (cachedDrafts === undefined) {
    return undefined;
  }
  return findGameDraft(cachedDrafts, key);
}

export async function listGameDrafts(): Promise<GameDraft[]> {
  if (cachedDrafts !== undefined) {
    return cachedDrafts;
  }
  const stored = normalizeGameDrafts(await readJson(KEY));
  if (stored.length > 0) {
    cachedDrafts = stored;
    return stored;
  }
  const legacy = normalizeGameDrafts(await readJson(LEGACY_KEY));
  cachedDrafts = legacy;
  if (legacy.length > 0) {
    await writeDrafts(legacy);
    await AsyncStorage.removeItem(LEGACY_KEY);
  }
  return cachedDrafts;
}

export async function loadGameDraft(key: GameDraftKey): Promise<GameDraft | null> {
  const drafts = await listGameDrafts();
  return findGameDraft(drafts, key);
}

export async function saveGameDraft(draft: GameDraft): Promise<void> {
  const drafts = await listGameDrafts();
  await writeDrafts(upsertGameDraft(drafts, draft));
}

export async function clearGameDraft(key: GameDraftKey): Promise<void> {
  const drafts = await listGameDrafts();
  await writeDrafts(removeGameDraft(drafts, key));
}
