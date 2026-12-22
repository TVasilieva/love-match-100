import { FREE_HINTS_PER_READING } from './coins';

/** How many finished readings are already in history when this one begins. */
export type ReadingWarmth = 'first' | 'early' | 'regular';

export function warmthForCompletedCount(completedFortunes: number): ReadingWarmth {
  if (completedFortunes <= 0) {
    return 'first';
  }
  if (completedFortunes <= 2) {
    return 'early';
  }
  return 'regular';
}

export function freeHintsForWarmth(warmth: ReadingWarmth): number {
  if (warmth === 'first') {
    return 20;
  }
  if (warmth === 'early') {
    return 8;
  }
  return FREE_HINTS_PER_READING;
}

/** Free “cross every pair on this sheet” runs — strong help for the first sessions. */
export function freeAutoStagesForWarmth(warmth: ReadingWarmth): number {
  if (warmth === 'first') {
    return 3;
  }
  if (warmth === 'early') {
    return 1;
  }
  return 0;
}