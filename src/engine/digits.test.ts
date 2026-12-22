import { describe, expect, it } from 'vitest';
import {
  initialBoardColumns,
  PLAYABLE_MAX_COLUMNS,
  sequenceDigitsUpTo,
} from './digits';

describe('initialBoardColumns', () => {
  it('matches digit stream width for young ages', () => {
    expect(initialBoardColumns(8)).toBe(sequenceDigitsUpTo(8).length);
    expect(initialBoardColumns(18)).toBe(26);
  });

  it('uses one playability cap so seniors are not narrower than middle age', () => {
    expect(initialBoardColumns(32)).toBe(PLAYABLE_MAX_COLUMNS);
    expect(initialBoardColumns(50)).toBe(PLAYABLE_MAX_COLUMNS);
    expect(initialBoardColumns(61)).toBe(PLAYABLE_MAX_COLUMNS);
    expect(initialBoardColumns(35)).toBe(initialBoardColumns(61));
  });
});