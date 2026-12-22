export function digitsWithoutZeros(value: string | number): number[] {
  return String(value)
    .replace(/0/g, '')
    .split('')
    .map((char) => Number(char))
    .filter((digit) => digit >= 1 && digit <= 9);
}

export function sequenceToOneHundred(): number[] {
  const digits: number[] = [];
  for (let n = 1; n <= 100; n += 1) {
    digits.push(...digitsWithoutZeros(n));
  }
  return digits;
}

export function dateDigits(date: Date): number[] {
  const day = date.getDate();
  const month = date.getMonth() + 1;
  const year = date.getFullYear();
  return digitsWithoutZeros(`${day}${month}${year}`);
}

export function nameLetters(name: string): string[] {
  return name
    .replace(/[\s-]+/g, '')
    .split('')
    .filter(Boolean);
}

export function letterCount(name: string): number {
  return Math.max(2, nameLetters(name).length);
}

export function sequenceDigitsUpTo(max: number): number[] {
  const digits: number[] = [];
  for (let n = 1; n <= max; n += 1) {
    digits.push(...digitsWithoutZeros(n));
  }
  return digits;
}

/** Minimum row width on the age-number stage. */
export const MIN_AGE_COLUMNS = 6;
/** Same ceiling for every age: long 1…age streams wrap to more rows, not endless sideways scroll. */
export const PLAYABLE_MAX_COLUMNS = 28;

/**
 * Width of the first grid row: count of digits in numbers 1…age
 * (e.g. age 32 → width of digit stream «1…32», not «32 columns»).
 */
export function initialBoardColumns(age: number): number {
  const width = sequenceDigitsUpTo(age).length;
  const base = Math.max(width, MIN_AGE_COLUMNS);
  return Math.min(base, PLAYABLE_MAX_COLUMNS);
}

export function buildFortuneDigits(fortuneDate: Date): number[] {
  return [...sequenceToOneHundred(), ...dateDigits(fortuneDate)];
}

export function chunkRows<T>(items: T[], columns: number): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += columns) {
    rows.push(items.slice(i, i + columns));
  }
  return rows;
}
