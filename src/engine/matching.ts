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
  for (let i = 0; i < cells.length; i += 1) {
    const cell = cells[i];
    if (!cell.crossed && cell.col === first.col && cell.row > minRow && cell.row < maxRow) {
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
  const seen = new Set<string>();
  const record = (first: DigitCell, second: DigitCell) => {
    if (first.id === second.id || !arePairable(first.value, second.value)) {
      return;
    }
    const lo = first.index < second.index ? first : second;
    const hi = first.index < second.index ? second : first;
    const key = `${lo.id}|${hi.id}`;
    if (seen.has(key)) {
      return;
    }
    seen.add(key);
    matches.push([lo, hi]);
  };

  for (let i = 0; i < live.length - 1; i += 1) {
    record(live[i], live[i + 1]);
  }
  if (live.length >= 2) {
    record(live[0], live[live.length - 1]);
  }

  // Only consecutive live cells in a column can be vertical neighbors.
  const lastLiveByCol = new Map<number, DigitCell>();
  let rowSorted = true;
  for (let i = 1; i < live.length; i += 1) {
    if (live[i].row < live[i - 1].row) {
      rowSorted = false;
      break;
    }
  }
  if (rowSorted) {
    for (let i = 0; i < live.length; i += 1) {
      const cell = live[i];
      const prev = lastLiveByCol.get(cell.col);
      if (prev && prev.row !== cell.row) {
        record(prev, cell);
      }
      lastLiveByCol.set(cell.col, cell);
    }
  } else {
    const byCol = new Map<number, DigitCell[]>();
    for (let i = 0; i < live.length; i += 1) {
      const cell = live[i];
      const column = byCol.get(cell.col);
      if (column) {
        column.push(cell);
      } else {
        byCol.set(cell.col, [cell]);
      }
    }
    for (const column of byCol.values()) {
      column.sort((a, b) => a.row - b.row);
      for (let i = 0; i < column.length - 1; i += 1) {
        if (column[i].row !== column[i + 1].row) {
          record(column[i], column[i + 1]);
        }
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

/** Classic Sotnya: leftover digit COUNT is the answer. Fold only while above 27. */
export function reduceMeaningCount(count: number): number {
  let value = Math.max(0, Math.floor(count));
  while (value > 27) {
    value = String(value)
      .split('')
      .reduce((sum, digit) => sum + Number(digit), 0);
  }
  return value;
}
