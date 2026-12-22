import { describe, expect, it } from 'vitest';
import { buildFortuneDigits } from './digits';
import { buildBoard, canCross, findMatches, reduceMeaningCount } from './matching';

describe('reduceMeaningCount', () => {
  it('keeps leftover counts from 1 to 27 as the answer', () => {
    expect(reduceMeaningCount(1)).toBe(1);
    expect(reduceMeaningCount(15)).toBe(15);
    expect(reduceMeaningCount(27)).toBe(27);
  });

  it('adds digits of the leftover count only while it is above 27', () => {
    expect(reduceMeaningCount(28)).toBe(10);
    expect(reduceMeaningCount(36)).toBe(9);
    expect(reduceMeaningCount(99)).toBe(18);
  });

  it('keeps zero as the all-crossed result', () => {
    expect(reduceMeaningCount(0)).toBe(0);
  });
});

describe('findMatches', () => {
  it('matches exhaustive canCross pairs across row widths and crossed gaps', () => {
    const digits = buildFortuneDigits(new Date(2027, 8, 3));
    for (const cols of [3, 6, 10, 45]) {
      const board = buildBoard(digits, cols, 1).map((cell, index) =>
        index % 5 === 1 ? { ...cell, crossed: true } : cell,
      );
      const fast = findMatches(board)
        .map(([a, b]) => `${a.id}|${b.id}`)
        .sort();
      const brute: string[] = [];
      for (let i = 0; i < board.length; i += 1) {
        for (let j = i + 1; j < board.length; j += 1) {
          if (canCross(board, board[i], board[j])) {
            brute.push(`${board[i].id}|${board[j].id}`);
          }
        }
      }
      brute.sort();
      expect(fast).toEqual(brute);
    }
  });
});
