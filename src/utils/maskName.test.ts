import { describe, expect, it } from 'vitest';
import { maskedNameLength } from './maskName';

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
