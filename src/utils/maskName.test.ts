import { describe, expect, it } from 'vitest';
import { maskedNameLength, starsThatFit } from './maskName';

describe('maskedNameLength', () => {
  it('ignores spaces at the edges', () => {
    expect(maskedNameLength('DIe')).toBe(3);
    expect(maskedNameLength(' DIe')).toBe(3);
    expect(maskedNameLength('DIe ')).toBe(3);
    expect(maskedNameLength('  DIe  ')).toBe(3);
  });

  it('does not count spaces inside the name', () => {
    expect(maskedNameLength('Li Ming')).toBe(6);
  });
});

describe('starsThatFit', () => {
  it('returns only whole stars that fit the width', () => {
    expect(starsThatFit(0, 14)).toBe(0);
    expect(starsThatFit(14, 14)).toBe(1);
    expect(starsThatFit(28, 14)).toBe(1);
    expect(starsThatFit(29, 14)).toBe(2);
    expect(starsThatFit(50, 14)).toBe(3);
  });
});
