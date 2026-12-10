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

/** Width of the first grid row: digits of numbers 1…age (not «age columns» of 1–100). */
export function initialBoardColumns(age: number): number {
  const width = sequenceDigitsUpTo(age).length;
  return Math.min(Math.max(width, 6), 80);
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
