import { describe, expect, it } from 'vitest';
import { validateDisplayName, validateFortuneDate } from './validation';

function expectNameOk(name: string) {
  const r = validateDisplayName(name);
  expect(r.errors.name).toBeUndefined();
}

function expectNameFail(name: string, key = 'validation.name') {
  const r = validateDisplayName(name);
  expect(r.errors.name).toBe(key);
}

describe('validateDisplayName', () => {
  it.each([
    'Мелдiр',
    'Мелдир',
    'Әлім',
    'Қайрат',
    'Марьяна',
    'Іван',
    '李明',
    '李',
    '민지',
    '김민수',
    '山田太郎',
    'Jean-Pierre',
    "O'Brien",
  ])('accepts %s', expectNameOk);

  it.each(['123', 'Анна2'])('rejects digits in %s', (name) => {
    expectNameFail(name, 'validation.nameDigits');
  });

  it.each(['@test', '(', 'Анна(', '--'])('rejects symbols in %s', (name) => {
    expectNameFail(name, 'validation.nameSymbols');
  });

  it('rejects empty', () => {
    expectNameFail('');
  });
});

describe('validateFortuneDate', () => {
  it('rejects past date 03.09.2024', () => {
    expect(validateFortuneDate('03.09.2024').error).toBe('validation.dateFuture');
  });

  it('accepts future date 03.09.2027', () => {
    const res = validateFortuneDate('03.09.2027');
    expect(res.error).toBeUndefined();
    expect(res.date?.getFullYear()).toBe(2027);
    expect(res.date?.getMonth()).toBe(8);
    expect(res.date?.getDate()).toBe(3);
  });

  it('accepts today', () => {
    const today = new Date();
    const value = `${String(today.getDate()).padStart(2, '0')}.${String(today.getMonth() + 1).padStart(2, '0')}.${today.getFullYear()}`;
    expect(validateFortuneDate(value).error).toBeUndefined();
  });

  it('rejects yesterday', () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const value = `${String(yesterday.getDate()).padStart(2, '0')}.${String(yesterday.getMonth() + 1).padStart(2, '0')}.${yesterday.getFullYear()}`;
    expect(validateFortuneDate(value).error).toBe('validation.dateFuture');
  });

  it('rejects invalid calendar date', () => {
    expect(validateFortuneDate('31.02.2027').error).toBe('validation.dateFormat');
  });

  it('rejects date more than 50 years ahead', () => {
    expect(validateFortuneDate('03.09.2099').error).toBe('validation.dateFar');
  });
});
