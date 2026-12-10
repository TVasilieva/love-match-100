import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import {
  normalizeName,
  validateAuth,
  validateDisplayName,
  validatePartner,
} from '../utils/validation';
import { FortuneRecord, SavedPerson, UserProfile } from './types';

function firstError(errors: Record<string, string>, fallback: string) {
  const code = Object.values(errors)[0];
  return code ?? fallback;
}

export function createId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

const KEYS = {
  users: 'lm100.users',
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

export async function hashPassword(password: string, salt: string) {
  return Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${salt}:${password}`,
  );
}

export async function getSessionUser(): Promise<UserProfile | null> {
  const userId = await AsyncStorage.getItem(KEYS.session);
  if (!userId) {
    return null;
  }
  const users = await readJson<UserProfile[]>(KEYS.users, []);
  return users.find((user) => user.id === userId) ?? null;
}

export async function signUp(name: string, email: string, password: string) {
  const authErrors = validateAuth({ name, email, password, needName: true });
  if (Object.keys(authErrors).length) {
    throw new Error(firstError(authErrors, 'Invalid signup data'));
  }
  const users = await readJson<UserProfile[]>(KEYS.users, []);
  const normalized = email.trim().toLowerCase();
  if (users.some((user) => user.email === normalized)) {
    throw new Error('Этот email уже зарегистрирован');
  }
  const display = validateDisplayName(name);
  const salt = createId();
  const user: UserProfile = {
    id: createId(),
    name: display.name,
    email: normalized,
    salt,
    passwordHash: await hashPassword(password, salt),
    createdAt: new Date().toISOString(),
  };
  await writeJson(KEYS.users, [...users, user]);
  await AsyncStorage.setItem(KEYS.session, user.id);
  return user;
}

export async function signIn(email: string, password: string) {
  const users = await readJson<UserProfile[]>(KEYS.users, []);
  const user = users.find((item) => item.email === email.trim().toLowerCase());
  if (!user) {
    throw new Error('Неверный email или пароль');
  }
  const hash = await hashPassword(password, user.salt);
  if (hash !== user.passwordHash) {
    throw new Error('Неверный email или пароль');
  }
  await AsyncStorage.setItem(KEYS.session, user.id);
  return user;
}

export async function signOut() {
  await AsyncStorage.removeItem(KEYS.session);
}

export async function signInGuest() {
  const users = await readJson<UserProfile[]>(KEYS.users, []);
  const email = 'guest@local';
  let user = users.find((item) => item.email === email);
  if (!user) {
    const salt = createId();
    user = {
      id: createId(),
      // Empty until AskDisplayNameModal collects a real name.
      name: '',
      email,
      salt,
      passwordHash: await hashPassword('guest', salt),
      createdAt: new Date().toISOString(),
    };
    await writeJson(KEYS.users, [...users, user]);
  }
  await AsyncStorage.setItem(KEYS.session, user.id);
  return user;
}

export async function updateProfile(userId: string, name: string) {
  const trimmed = name.trim();
  // Empty clears the display name and re-opens the ask-name modal.
  if (!trimmed) {
    const users = await readJson<UserProfile[]>(KEYS.users, []);
    const next = users.map((user) => (user.id === userId ? { ...user, name: '' } : user));
    await writeJson(KEYS.users, next);
    return next.find((user) => user.id === userId) ?? null;
  }
  const checked = validateDisplayName(name);
  if (Object.keys(checked.errors).length) {
    throw new Error(firstError(checked.errors, 'Invalid name'));
  }
  const users = await readJson<UserProfile[]>(KEYS.users, []);
  const next = users.map((user) =>
    user.id === userId ? { ...user, name: checked.name } : user,
  );
  await writeJson(KEYS.users, next);
  return next.find((user) => user.id === userId) ?? null;
}

export async function listPeople(ownerId: string) {
  const people = await readJson<SavedPerson[]>(KEYS.people, []);
  return people
    .filter((person) => person.ownerId === ownerId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getPerson(ownerId: string, personId: string) {
  const people = await readJson<SavedPerson[]>(KEYS.people, []);
  return people.find((person) => person.ownerId === ownerId && person.id === personId) ?? null;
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

export async function savePerson(
  ownerId: string,
  input: { name: string; age: number },
) {
  const checked = validatePartner({ name: input.name, age: String(input.age) });
  if (Object.keys(checked.errors).length || !Number.isInteger(checked.age)) {
    throw new Error(firstError(checked.errors, 'Invalid person'));
  }
  const people = await readJson<SavedPerson[]>(KEYS.people, []);
  const existing = people.find(
    (person) =>
      person.ownerId === ownerId &&
      samePartner(person, { name: checked.name, age: checked.age }),
  );
  if (existing) {
    return existing;
  }
  const person: SavedPerson = {
    id: createId(),
    ownerId,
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
    ownerId: person.ownerId,
    name: checked.name,
    age: checked.age,
    createdAt: person.createdAt,
  };
  const exists = people.some(
    (item) => item.id === cleaned.id && item.ownerId === cleaned.ownerId,
  );
  if (!exists) {
    throw new Error('Person not found');
  }
  const duplicate = people.some(
    (item) =>
      item.id !== cleaned.id &&
      item.ownerId === cleaned.ownerId &&
      samePartner(item, cleaned),
  );
  if (duplicate) {
    return;
  }
  await writeJson(
    KEYS.people,
    people.map((item) =>
      item.id === cleaned.id && item.ownerId === cleaned.ownerId ? cleaned : item,
    ),
  );
}

export async function deletePerson(personId: string) {
  const people = await readJson<SavedPerson[]>(KEYS.people, []);
  await writeJson(
    KEYS.people,
    people.filter((item) => item.id !== personId),
  );
}

export async function listHistory(ownerId: string) {
  const history = await readJson<FortuneRecord[]>(KEYS.history, []);
  return history
    .filter((item) => item.ownerId === ownerId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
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
    ...record,
    personName,
    personAge,
    remainingCount: Math.floor(remainingCount),
    id: record.id ?? createId(),
    createdAt: new Date().toISOString(),
  };
  await writeJson(KEYS.history, [next, ...history].slice(0, 50));
  await rememberNameSelected(record.ownerId, personName);
  return next;
}

type NameOrderMap = Record<string, string[]>;

/** Move a name to the front of the per-user suggestion order. */
export async function rememberNameSelected(ownerId: string, name: string) {
  const trimmed = name.trim();
  if (!trimmed) {
    return;
  }
  const all = await readJson<NameOrderMap>(KEYS.nameOrder, {});
  const prev = all[ownerId] ?? [];
  const next = [
    trimmed,
    ...prev.filter((item) => item.trim().toLowerCase() !== trimmed.toLowerCase()),
  ].slice(0, 40);
  all[ownerId] = next;
  await writeJson(KEYS.nameOrder, all);
}

/**
 * Unique existing names for autocomplete, sorted by last selected
 * (then by latest history / saved partner).
 */
export async function listNameSuggestions(ownerId: string): Promise<string[]> {
  const [orderMap, people, history] = await Promise.all([
    readJson<NameOrderMap>(KEYS.nameOrder, {}),
    listPeople(ownerId),
    listHistory(ownerId),
  ]);
  const order = orderMap[ownerId] ?? [];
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
    // Newer saved partners first among equals.
    touch(person.name, Date.parse(person.createdAt) || people.length - index);
  });
  history.forEach((item, index) => {
    touch(item.personName, Date.parse(item.createdAt) || history.length - index);
  });
  // Explicit selection order wins over timestamps.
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
