import AsyncStorage from '@react-native-async-storage/async-storage';
import { reduceMeaningCount } from '../engine/matching';
import { fortuneMeaning } from '../i18n/fortuneCopy';
import { markEntered } from './store';
import { FortuneRecord, SavedPerson } from './types';

const PEOPLE_KEY = 'lm100.people';
const HISTORY_KEY = 'lm100.history';
export const HOME_PREVIEW_SEED_TAG = 'home-preview-seed';

const DEMO_NAMES = [
  'Мила',
  'Олег',
  'Ира',
  'Дима',
  'Соня',
  'Коля',
  'Лена',
  'Женя',
  'Паша',
  'Настя',
  'Миша',
  'Катя',
  'Серёжа',
  'Юля',
  'Андрей',
  'Марина',
  'Витя',
  'Оля',
  'Гриша',
  'Таня',
  'Рома',
  'Света',
  'Артём',
  'Полина',
  'Макс',
  'Алина',
  'Стас',
  'Вера',
  'Игорь',
  'Лиза',
] as const;

function isDemoPerson(person: SavedPerson): boolean {
  return person.id.startsWith(HOME_PREVIEW_SEED_TAG);
}

function isDemoHistory(item: FortuneRecord): boolean {
  return item.id.startsWith(HOME_PREVIEW_SEED_TAG);
}

export function homePreviewSeedEnabled(): boolean {
  return __DEV__ && process.env.EXPO_PUBLIC_SEED_HOME_PREVIEW === '1';
}

async function readPeople(): Promise<SavedPerson[]> {
  const raw = await AsyncStorage.getItem(PEOPLE_KEY);
  if (!raw) {
    return [];
  }
  try {
    return JSON.parse(raw) as SavedPerson[];
  } catch {
    return [];
  }
}

async function readHistory(): Promise<FortuneRecord[]> {
  const raw = await AsyncStorage.getItem(HISTORY_KEY);
  if (!raw) {
    return [];
  }
  try {
    return JSON.parse(raw) as FortuneRecord[];
  } catch {
    return [];
  }
}

function buildDemoPeople(): SavedPerson[] {
  const now = Date.now();
  return DEMO_NAMES.map((name, index) => ({
    id: `${HOME_PREVIEW_SEED_TAG}-${index}`,
    name,
    age: 18 + (index % 25),
    createdAt: new Date(now - index * 3_600_000).toISOString(),
  }));
}

function buildDemoHistory(language: string): FortuneRecord[] {
  const now = Date.now();
  return DEMO_NAMES.map((name, index) => {
    const rawCount = ((index + 1) * 11 + 7) % 99;
    const remainingCount = reduceMeaningCount(rawCount);
    const meaning = fortuneMeaning(language, remainingCount);
    const fortuneDay = new Date(now + (index + 3) * 86_400_000);
    const fortuneDate = fortuneDay.toISOString().slice(0, 10);
    return {
      id: `${HOME_PREVIEW_SEED_TAG}-h-${index}`,
      personName: name,
      personAge: 18 + (index % 25),
      remainingCount,
      label: meaning.label,
      fortuneDate,
      meaningText: meaning.text,
      createdAt: new Date(now - index * 3_600_000 - 120_000).toISOString(),
    };
  });
}

/** Dev only: inject 30 partners + 30 readings for Home pagination preview. */
export async function applyHomePreviewSeed(language = 'ru'): Promise<void> {
  if (!homePreviewSeedEnabled()) {
    return;
  }

  const [people, history] = await Promise.all([readPeople(), readHistory()]);
  const keptPeople = people.filter((person) => !isDemoPerson(person));
  const keptHistory = history.filter((item) => !isDemoHistory(item));
  const demoPeople = buildDemoPeople();
  const demoHistory = buildDemoHistory(language);

  await Promise.all([
    AsyncStorage.setItem(PEOPLE_KEY, JSON.stringify([...demoPeople, ...keptPeople])),
    AsyncStorage.setItem(HISTORY_KEY, JSON.stringify([...demoHistory, ...keptHistory])),
    markEntered(),
  ]);
}

/** Remove injected demo rows (dev). */
export async function clearHomePreviewSeed(): Promise<void> {
  if (!__DEV__) {
    return;
  }
  const [people, history] = await Promise.all([readPeople(), readHistory()]);
  await Promise.all([
    AsyncStorage.setItem(PEOPLE_KEY, JSON.stringify(people.filter((p) => !isDemoPerson(p)))),
    AsyncStorage.setItem(
      HISTORY_KEY,
      JSON.stringify(history.filter((item) => !isDemoHistory(item))),
    ),
  ]);
}