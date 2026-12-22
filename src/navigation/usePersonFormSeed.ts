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
type PresetPerson = { name: string; age?: number };

export function usePersonFormSeed(
  ready: boolean,
  personId: string | undefined,
  person: SavedPerson | null,
  preset?: PresetPerson,
): SeededForm {
  const sourceKey = !ready
    ? null
    : personId
      ? (person?.id ?? null)
      : preset?.name
        ? `preset:${preset.name}:${preset.age ?? ''}`
        : 'new';
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [saveToo, setSaveToo] = useState(false);

  if (sourceKey !== null && sourceKey !== loadedKey) {
    setLoadedKey(sourceKey);
    if (person) {
      setName(person.name);
      setAge(String(person.age));
    } else if (preset?.name) {
      setName(preset.name);
      setAge(typeof preset.age === 'number' ? String(preset.age) : '');
    } else {
      setName('');
      setAge('');
    }
    setSaveToo(false);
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
