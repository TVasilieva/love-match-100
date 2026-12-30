import { describe, expect, it } from 'vitest';
import {
  GAME_DRAFT_LIMIT,
  GameDraft,
  normalizeGameDrafts,
  removeGameDraft,
  sameGameDraft,
  upsertGameDraft,
} from './gameDraft';

function draft(partial: Partial<GameDraft> & Pick<GameDraft, 'name' | 'birthDate'>): GameDraft {
  return {
    age: 20,
    cells: [{ id: 'a' } as GameDraft['cells'][number]],
    stage: 1,
    columns: 8,
    updatedAt: '2026-12-31T00:00:00.000Z',
    ...partial,
  };
}

describe('normalizeGameDrafts', () => {
  it('wraps a legacy single draft', () => {
    const one = draft({ name: 'Ada', birthDate: '2026-12-31T00:00:00.000Z' });
    expect(normalizeGameDrafts(one)).toEqual([one]);
  });

  it('keeps several readings and drops broken rows', () => {
    const first = draft({
      name: 'Ada',
      birthDate: '2026-12-31T00:00:00.000Z',
      updatedAt: '2026-12-30T00:00:00.000Z',
    });
    const second = draft({
      name: 'Bea',
      birthDate: '2027-01-01T00:00:00.000Z',
      updatedAt: '2026-12-31T00:00:00.000Z',
    });
    expect(normalizeGameDrafts([first, { name: 'Nope' }, second]).map((item) => item.name)).toEqual([
      'Bea',
      'Ada',
    ]);
  });
});

describe('upsertGameDraft', () => {
  it('updates the same reading and keeps the others', () => {
    const ada = draft({ name: 'Ada', birthDate: '2026-12-31T00:00:00.000Z', stage: 1 });
    const bea = draft({ name: 'Bea', birthDate: '2027-01-01T00:00:00.000Z' });
    const next = upsertGameDraft([ada, bea], { ...ada, stage: 2, updatedAt: '2026-12-31T12:00:00.000Z' });
    expect(next).toHaveLength(2);
    expect(next[0]?.name).toBe('Ada');
    expect(next[0]?.stage).toBe(2);
    expect(next[1]?.name).toBe('Bea');
  });

  it('drops the oldest reading when the list is full', () => {
    const list = Array.from({ length: GAME_DRAFT_LIMIT }, (_, index) =>
      draft({
        name: `P${index}`,
        birthDate: `2026-12-${String(index + 1).padStart(2, '0')}T00:00:00.000Z`,
        updatedAt: `2026-12-01T00:00:${String(index).padStart(2, '0')}.000Z`,
      }),
    );
    const next = upsertGameDraft(
      list,
      draft({
        name: 'New',
        birthDate: '2027-01-02T00:00:00.000Z',
        updatedAt: '2026-12-31T23:00:00.000Z',
      }),
    );
    expect(next).toHaveLength(GAME_DRAFT_LIMIT);
    expect(next[0]?.name).toBe('New');
    expect(next.some((item) => item.name === 'P0')).toBe(false);
  });
});

describe('removeGameDraft', () => {
  it('clears only the matching reading', () => {
    const ada = draft({ name: 'Ada', birthDate: '2026-12-31T00:00:00.000Z' });
    const bea = draft({ name: 'Bea', birthDate: '2027-01-01T00:00:00.000Z' });
    expect(removeGameDraft([ada, bea], ada)).toEqual([bea]);
    expect(sameGameDraft(ada, { name: 'Ada', age: 20, birthDate: ada.birthDate })).toBe(true);
    expect(sameGameDraft(ada, { name: ' ada ', age: 20, birthDate: ada.birthDate })).toBe(true);
  });
});
