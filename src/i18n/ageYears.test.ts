import { describe, expect, it } from 'vitest';
import { ageYearsWord } from './ageYears';

describe('ageYearsWord', () => {
  it('uses Russian plural forms', () => {
    expect(ageYearsWord(1, 'ru', 'лет')).toBe('год');
    expect(ageYearsWord(21, 'ru', 'лет')).toBe('год');
    expect(ageYearsWord(33, 'ru', 'лет')).toBe('года');
    expect(ageYearsWord(11, 'ru', 'лет')).toBe('лет');
    expect(ageYearsWord(28, 'ru', 'лет')).toBe('лет');
  });

  it('uses Ukrainian plural forms', () => {
    expect(ageYearsWord(1, 'uk', 'років')).toBe('рік');
    expect(ageYearsWord(33, 'uk', 'років')).toBe('роки');
    expect(ageYearsWord(28, 'uk', 'років')).toBe('років');
  });
});
