/** Extra space around the hinted pair so gold borders stay inside the viewport. */
export const HINT_FRAME_PAD = 20;
/** Hint camera stays a step below max pinch zoom so neighbouring cells stay readable. */
export const HINT_MAX_SCALE = 1.15;

export type HintPairFrameInput = {
  minCol: number;
  maxCol: number;
  minRow: number;
  maxRow: number;
  step: number;
  gridPad: number;
  letterOffset: number;
  viewportW: number;
  viewportH: number;
  minScale: number;
  maxScale: number;
  viewInset: number;
};

export type HintPairFrame = {
  scale: number;
  centerX: number;
  centerY: number;
};

/** Scale and content center that keep both hinted cells fully on screen. */
export function frameHintPair(input: HintPairFrameInput): HintPairFrame {
  const left = input.gridPad + input.minCol * input.step;
  const top = input.gridPad + input.letterOffset + input.minRow * input.step;
  const right = input.gridPad + (input.maxCol + 1) * input.step;
  const bottom = input.gridPad + input.letterOffset + (input.maxRow + 1) * input.step;
  const boxW = Math.max(1, right - left + HINT_FRAME_PAD * 2);
  const boxH = Math.max(1, bottom - top + HINT_FRAME_PAD * 2);
  const innerW = Math.max(1, input.viewportW - input.viewInset * 2);
  const innerH = Math.max(1, input.viewportH - input.viewInset * 2);
  const fit = Math.min(innerW / boxW, innerH / boxH);
  const lo = Math.min(input.minScale, input.maxScale);
  const hi = Math.max(lo, Math.min(HINT_MAX_SCALE, Math.max(input.minScale, input.maxScale)));
  const scale = Math.min(hi, Math.max(lo, fit));
  return {
    scale,
    centerX: (left + right) / 2,
    centerY: (top + bottom) / 2,
  };
}
