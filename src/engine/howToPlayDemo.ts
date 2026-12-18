import { buildBoard, canCross, DigitCell } from './matching';

export type HowToStep = {
  id: 'intro' | 'adjacent' | 'sumTen' | 'through' | 'edges';
  messageKey: string;
  digits: number[];
  columns: number;
  /** indices to highlight / allow tapping */
  targets: [number, number];
  /** already crossed (for “through a crossed cell”) */
  preCrossed?: number[];
};

/** Wide intro board, then four tiny boards — one mechanic each. */
export const HOW_TO_STEPS: HowToStep[] = [
  {
    id: 'intro',
    messageKey: 'tutorial.coachColumns',
    digits: [1, 2, 3, 4, 5, 6, 7, 8, 9, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    columns: 18,
    targets: [0, 1],
  },
  {
    id: 'adjacent',
    messageKey: 'tutorial.adjacent',
    digits: [1, 1, 4, 3],
    columns: 4,
    targets: [0, 1],
  },
  {
    id: 'sumTen',
    messageKey: 'tutorial.sumTen',
    digits: [3, 7, 2, 1],
    columns: 4,
    targets: [0, 1],
  },
  {
    id: 'through',
    messageKey: 'tutorial.through',
    digits: [2, 9, 8, 1],
    columns: 4,
    targets: [0, 2],
    preCrossed: [1],
  },
  {
    id: 'edges',
    messageKey: 'tutorial.edges',
    digits: [5, 1, 3, 5],
    columns: 4,
    targets: [0, 3],
    preCrossed: [1, 2],
  },
];

export function boardForStep(step: HowToStep): DigitCell[] {
  const cells = buildBoard(step.digits, step.columns, 0);
  if (!step.preCrossed?.length) {
    return cells;
  }
  return cells.map((cell, index) =>
    step.preCrossed!.includes(index)
      ? { ...cell, crossed: true, selected: false, hinted: false }
      : cell,
  );
}

export function trySelectDemoCell(
  cells: DigitCell[],
  cellId: string,
  allowedIds: string[],
): { cells: DigitCell[]; crossedPair: boolean } {
  const target = cells.find((cell) => cell.id === cellId);
  if (!target || target.crossed || !allowedIds.includes(cellId)) {
    return { cells, crossedPair: false };
  }

  const selected = cells.filter((cell) => cell.selected);
  if (selected.length === 1 && selected[0].id === cellId) {
    return {
      cells: cells.map((cell) => ({ ...cell, selected: false })),
      crossedPair: false,
    };
  }

  if (selected.length === 0) {
    return {
      cells: cells.map((cell) => ({
        ...cell,
        selected: cell.id === cellId,
        hinted: false,
      })),
      crossedPair: false,
    };
  }

  const first = selected[0];
  if (canCross(cells, first, target) && allowedIds.includes(first.id)) {
    return {
      cells: cells.map((cell) =>
        cell.id === first.id || cell.id === target.id
          ? { ...cell, crossed: true, selected: false, hinted: false }
          : { ...cell, selected: false, hinted: false },
      ),
      crossedPair: true,
    };
  }

  return {
    cells: cells.map((cell) => ({
      ...cell,
      selected: cell.id === cellId,
      hinted: false,
    })),
    crossedPair: false,
  };
}
