import { describe, expect, it } from 'vitest';
import { frameHintPair } from './hintFrame';

const base = {
  step: 48,
  gridPad: 8,
  letterOffset: 0,
  viewportW: 360,
  viewportH: 520,
  minScale: 0.6,
  maxScale: 1.45,
  viewInset: 8,
};

describe('frameHintPair', () => {
  it('zooms in on a neighbouring pair', () => {
    const framed = frameHintPair({
      ...base,
      minCol: 2,
      maxCol: 3,
      minRow: 1,
      maxRow: 1,
    });
    expect(framed.scale).toBe(1.15);
    expect(framed.centerX).toBe(8 + 3 * 48);
    expect(framed.centerY).toBe(8 + 1.5 * 48);
  });

  it('zooms out so a wrap pair on opposite edges still fits', () => {
    const framed = frameHintPair({
      ...base,
      minCol: 0,
      maxCol: 8,
      minRow: 2,
      maxRow: 3,
    });
    const boxW = 9 * 48 + 40;
    expect(framed.scale).toBeCloseTo((360 - 16) / boxW, 5);
    expect(framed.scale).toBeLessThan(1);
    expect(framed.centerX).toBe(8 + 4.5 * 48);
  });

  it('zooms out so a 28-column wrap pair still fits', () => {
    const framed = frameHintPair({
      ...base,
      viewportW: 390,
      viewportH: 589,
      minScale: 0.3,
      minCol: 0,
      maxCol: 27,
      minRow: 3,
      maxRow: 4,
    });
    expect(framed.scale).toBe(0.3);
    expect(framed.centerX).toBe(8 + 14 * 48);
  });

  it('does not zoom out past the board minimum', () => {
    const framed = frameHintPair({
      ...base,
      minScale: 0.85,
      minCol: 0,
      maxCol: 8,
      minRow: 0,
      maxRow: 1,
    });
    expect(framed.scale).toBe(0.85);
  });
});
