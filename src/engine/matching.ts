export type DigitCell = {
  id: string;
  value: number;
  index: number;
  row: number;
  col: number;
  crossed: boolean;
  selected: boolean;
  hinted: boolean;
};

export function buildBoard(
  digits: number[],
  columns: number,
  stage: number,
): DigitCell[] {
  return digits.map((value, index) => ({
    id: `s${stage}-${index}`,
    value,
    index,
    row: Math.floor(index / columns),
    col: index % columns,
    crossed: false,
    selected: false,
    hinted: false,
  }));
}

export function liveCells(cells: DigitCell[]): DigitCell[] {
  return cells.filter((cell) => !cell.crossed);
}

export function arePairable(a: number, b: number): boolean {
  return a === b || a + b === 10;
}

function isLinearNeighbor(cells: DigitCell[], first: DigitCell, second: DigitCell): boolean {
  const live = liveCells(cells);
  const i = live.findIndex((cell) => cell.id === first.id);
  const j = live.findIndex((cell) => cell.id === second.id);
  if (i < 0 || j < 0) {
    return false;
  }
  const lo = Math.min(i, j);
  const hi = Math.max(i, j);
  if (hi === lo + 1) {
    return true;
  }
  return lo === 0 && hi === live.length - 1 && live.length >= 2;
}

function isVerticalNeighbor(cells: DigitCell[], first: DigitCell, second: DigitCell): boolean {
  if (first.col !== second.col || first.row === second.row) {
    return false;
  }
  const minRow = Math.min(first.row, second.row);
  const maxRow = Math.max(first.row, second.row);
  for (let row = minRow + 1; row < maxRow; row += 1) {
    const between = cells.find((cell) => cell.row === row && cell.col === first.col);
    if (between && !between.crossed) {
      return false;
    }
  }
  return true;
}

export function canCross(
  cells: DigitCell[],
  first: DigitCell,
  second: DigitCell,
): boolean {
  if (first.id === second.id || first.crossed || second.crossed) {
    return false;
  }
  if (!arePairable(first.value, second.value)) {
    return false;
  }
  return isLinearNeighbor(cells, first, second) || isVerticalNeighbor(cells, first, second);
}

export function findMatches(cells: DigitCell[]): Array<[DigitCell, DigitCell]> {
  const live = liveCells(cells);
  const matches: Array<[DigitCell, DigitCell]> = [];
  for (let i = 0; i < live.length; i += 1) {
    for (let j = i + 1; j < live.length; j += 1) {
      if (canCross(cells, live[i], live[j])) {
        matches.push([live[i], live[j]]);
      }
    }
  }
  return matches;
}

export function firstMatch(cells: DigitCell[]): [DigitCell, DigitCell] | null {
  const matches = findMatches(cells);
  return matches[0] ?? null;
}

/** Live cells that can legally cross with `cellId`. */
export function partnerIdsFor(cells: DigitCell[], cellId: string): string[] {
  const ids: string[] = [];
  for (const [a, b] of findMatches(cells)) {
    if (a.id === cellId) {
      ids.push(b.id);
    } else if (b.id === cellId) {
      ids.push(a.id);
    }
  }
  return ids;
}

export function reduceMeaningCount(count: number): number {
  let value = count;
  while (value > 27) {
    value = String(value)
      .split('')
      .reduce((sum, digit) => sum + Number(digit), 0);
  }
  return value;
}
