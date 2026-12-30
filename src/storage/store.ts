import AsyncStorage from '@react-native-async-storage/async-storage';
import { normalizeName, validatePartner } from '../utils/validation';
import { FortuneRecord, SavedPerson } from './types';

function firstError(errors: Record<string, string>, fallback: string) {
  const code = Object.values(errors)[0];
  return code ?? fallback;
}

export function createId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

const KEYS = {
  entered: 'lm100.entered',
  /** Legacy local-account session. Read once so existing installs skip the welcome screen. */
  session: 'lm100.session',
  people: 'lm100.people',
  history: 'lm100.history',
  nameOrder: 'lm100.nameOrder',
};

async function readJson<T>(key: string, fallback: T): Promise<T> {
  const raw = await AsyncStorage.getItem(key);
  if (!raw) {
    return fallback;
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJson(key: string, value: unknown) {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

export async function hasEntered(): Promise<boolean> {
  const flag = await AsyncStorage.getItem(KEYS.entered);
  if (flag === '1') {
    return true;
  }
  const session = await AsyncStorage.getItem(KEYS.session);
  if (!session) {
    return false;
  }
  await AsyncStorage.setItem(KEYS.entered, '1');
  return true;
}

export async function markEntered(): Promise<void> {
  await AsyncStorage.setItem(KEYS.entered, '1');
}

export async function listPeople() {
  const people = await readJson<SavedPerson[]>(KEYS.people, []);
  return people.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getPerson(personId: string) {
  const people = await readJson<SavedPerson[]>(KEYS.people, []);
  return people.find((person) => person.id === personId) ?? null;
}

function samePartner(
  left: { name: string; age: number },
  right: { name: string; age: number },
) {
  return (
    left.age === right.age &&
    left.name.trim().toLowerCase() === right.name.trim().toLowerCase()
  );
}

export async function savePerson(input: { name: string; age: number }) {
  const checked = validatePartner({ name: input.name, age: String(input.age) });
  if (Object.keys(checked.errors).length || !Number.isInteger(checked.age)) {
    throw new Error(firstError(checked.errors, 'Invalid person'));
  }
  const people = await readJson<SavedPerson[]>(KEYS.people, []);
  const existing = people.find((person) =>
    samePartner(person, { name: checked.name, age: checked.age }),
  );
  if (existing) {
    return existing;
  }
  const person: SavedPerson = {
    id: createId(),
    name: checked.name,
    age: checked.age,
    createdAt: new Date().toISOString(),
  };
  await writeJson(KEYS.people, [person, ...people]);
  return person;
}

export async function updatePerson(person: SavedPerson) {
  const checked = validatePartner({ name: person.name, age: String(person.age) });
  if (Object.keys(checked.errors).length || !Number.isInteger(checked.age)) {
    throw new Error(firstError(checked.errors, 'Invalid person'));
  }
  const people = await readJson<SavedPerson[]>(KEYS.people, []);
  const cleaned: SavedPerson = {
    id: person.id,
    name: checked.name,
    age: checked.age,
    createdAt: person.createdAt,
  };
  const exists = people.some((item) => item.id === cleaned.id);
  if (!exists) {
    throw new Error('Person not found');
  }
  const duplicate = people.some(
    (item) => item.id !== cleaned.id && samePartner(item, cleaned),
  );
  if (duplicate) {
    return;
  }
  await writeJson(
    KEYS.people,
    people.map((item) => (item.id === cleaned.id ? cleaned : item)),
  );
}

export async function deletePerson(personId: string) {
  const people = await readJson<SavedPerson[]>(KEYS.people, []);
  await writeJson(
    KEYS.people,
    people.filter((item) => item.id !== personId),
  );
}

/** Max completed readings kept on device (oldest dropped). */
export const HISTORY_STORAGE_LIMIT = 200;
/** Recent results shown on Home before "Show more". */
export const HISTORY_HOME_INITIAL = 5;
export const HISTORY_HOME_LOAD_MORE = 10;
/** Saved partners on Home before "Show more". */
export const PARTNERS_HOME_INITIAL = 5;
export const PARTNERS_HOME_LOAD_MORE = 5;

/** QA: see «Show more» with 2+ readings. Set `EXPO_PUBLIC_PREVIEW_HISTORY_PAGINATION=1`. */
export function historyHomeInitialVisible(): number {
  return process.env.EXPO_PUBLIC_PREVIEW_HISTORY_PAGINATION === '1' ? 1 : HISTORY_HOME_INITIAL;
}

export function historyHomeLoadMoreStep(): number {
  return process.env.EXPO_PUBLIC_PREVIEW_HISTORY_PAGINATION === '1' ? 1 : HISTORY_HOME_LOAD_MORE;
}

export function partnersHomeInitialVisible(): number {
  return PARTNERS_HOME_INITIAL;
}

export function partnersHomeLoadMoreStep(): number {
  return PARTNERS_HOME_LOAD_MORE;
}

export async function listHistory() {
  const history = await readJson<FortuneRecord[]>(KEYS.history, []);
  return history.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function saveHistory(
  record: Omit<FortuneRecord, 'id' | 'createdAt'> & { id?: string },
) {
  const personName = normalizeName(record.personName);
  if (!personName) {
    throw new Error('Invalid history name');
  }
  const remainingCount = Number(record.remainingCount);
  if (!Number.isFinite(remainingCount) || remainingCount < 0) {
    throw new Error('Invalid remaining count');
  }
  let personAge = record.personAge;
  if (personAge != null) {
    const age = Number(personAge);
    if (!Number.isInteger(age) || age < 0) {
      throw new Error('Invalid history age');
    }
    personAge = age;
  }
  const history = await readJson<FortuneRecord[]>(KEYS.history, []);
  if (record.id) {
    const existing = history.find((item) => item.id === record.id);
    if (existing) {
      return existing;
    }
  }
  const next: FortuneRecord = {
    personName,
    personAge,
    remainingCount: Math.floor(remainingCount),
    label: record.label,
    fortuneDate: record.fortuneDate,
    meaningText: record.meaningText,
    id: record.id ?? createId(),
    createdAt: new Date().toISOString(),
  };
  await writeJson(KEYS.history, [next, ...history].slice(0, HISTORY_STORAGE_LIMIT));
  await rememberNameSelected(personName);
  return next;
}

/** Older builds stored name order per local account: `{ [ownerId]: string[] }`. */
function flattenNameOrder(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
  }
  if (!raw || typeof raw !== 'object') {
    return [];
  }
  const merged: string[] = [];
  for (const list of Object.values(raw as Record<string, unknown>)) {
    if (!Array.isArray(list)) {
      continue;
    }
    for (const name of list) {
      if (typeof name === 'string' && name.trim()) {
        merged.push(name);
      }
    }
  }
  return merged;
}

/** Move a name to the front of the suggestion order. */
export async function rememberNameSelected(name: string) {
  const trimmed = name.trim();
  if (!trimmed) {
    return;
  }
  const prev = flattenNameOrder(await readJson<unknown>(KEYS.nameOrder, []));
  const next = [
    trimmed,
    ...prev.filter((item) => item.trim().toLowerCase() !== trimmed.toLowerCase()),
  ].slice(0, 40);
  await writeJson(KEYS.nameOrder, next);
}

/**
 * Unique existing names for autocomplete, sorted by last selected
 * (then by latest history / saved partner).
 */
export async function listNameSuggestions(): Promise<string[]> {
  const [order, people, history] = await Promise.all([
    readJson<unknown>(KEYS.nameOrder, []).then(flattenNameOrder),
    listPeople(),
    listHistory(),
  ]);
  const lastSeen = new Map<string, number>();
  const display = new Map<string, string>();

  const touch = (raw: string, ts: number) => {
    const trimmed = raw.trim();
    if (!trimmed) {
      return;
    }
    const key = trimmed.toLowerCase();
    const prev = lastSeen.get(key) ?? 0;
    if (ts >= prev) {
      lastSeen.set(key, ts);
      display.set(key, trimmed);
    }
  };

  people.forEach((person, index) => {
    touch(person.name, Date.parse(person.createdAt) || people.length - index);
  });
  history.forEach((item, index) => {
    touch(item.personName, Date.parse(item.createdAt) || history.length - index);
  });
  order.forEach((name, index) => {
    touch(name, Date.now() + (order.length - index) * 1000);
  });

  const keys = [...display.keys()];
  keys.sort((a, b) => {
    const orderA = order.findIndex((name) => name.toLowerCase() === a);
    const orderB = order.findIndex((name) => name.toLowerCase() === b);
    if (orderA >= 0 || orderB >= 0) {
      if (orderA < 0) {
        return 1;
      }
      if (orderB < 0) {
        return -1;
      }
      return orderA - orderB;
    }
    return (lastSeen.get(b) ?? 0) - (lastSeen.get(a) ?? 0);
  });

  return keys.map((key) => display.get(key)!);
}
