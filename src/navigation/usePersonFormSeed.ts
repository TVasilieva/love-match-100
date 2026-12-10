import { useState } from 'react';
import { SavedPerson } from '../storage/types';

type SeededForm = {
  /** False until the route person (or “new”) has been applied once. */
  seeded: boolean;
  name: string;
  setName: (value: string) => void;
  age: string;
  setAge: (value: string) => void;
  saveToo: boolean;
  setSaveToo: (value: boolean) => void;
};

/**
 * Fill local form state once the person route has resolved.
 * Keeps edits local after the first seed (refresh / deep link safe).
 */
export function usePersonFormSeed(
  ready: boolean,
  personId: string | undefined,
  person: SavedPerson | null,
): SeededForm {
  const sourceKey = !ready ? null : personId ? (person?.id ?? null) : 'new';
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [saveToo, setSaveToo] = useState(true);

  if (sourceKey !== null && sourceKey !== loadedKey) {
    setLoadedKey(sourceKey);
    setName(person?.name ?? '');
    setAge(person ? String(person.age) : '');
    setSaveToo(!person);
  }

  return {
    seeded: loadedKey !== null,
    name,
    setName,
    age,
    setAge,
    saveToo,
    setSaveToo,
  };
}
