import { buildBoard, canCross, DigitCell } from './matching';

export type HowToStep = {
  id: 'intro' | 'controls' | 'zoom' | 'adjacent' | 'sumTen' | 'through' | 'wrap';
  messageKey: string;
  digits: number[];
  columns: number;
  /** indices to highlight / allow tapping */
  targets: [number, number];
  /** already crossed (for “through crossed cells”) */
  preCrossed?: number[];
  /** Tap drills off — advance with «Дальше» / «Готово» */
  observeOnly?: boolean;
};

/** 9×10: overflows ~2–3 cells horizontally and vertically so both scroll axes are easy to test. */
const INTRO_MATRIX = Array.from({ length: 90 }, (_, index) => ((index * 3 + 1) % 9) + 1);

/** 5×6: last of row 3 (index 14) and first of row 4 (index 15) are neighbors in reading order. */
const WRAP_MATRIX = [
  1, 2, 3, 4, 5,
  6, 7, 8, 9, 1,
  2, 3, 4, 6, 5,
  5, 7, 8, 9, 1,
  2, 3, 4, 6, 7,
  8, 9, 1, 2, 3,
];

export const HOW_TO_STEPS: HowToStep[] = [
  {
    id: 'intro',
    messageKey: 'tutorial.introMatrix',
    digits: INTRO_MATRIX,
    columns: 9,
    targets: [0, 1],
    observeOnly: true,
  },
  {
    id: 'zoom',
    messageKey: 'tutorial.zoomMatrix',
    digits: INTRO_MATRIX,
    columns: 9,
    targets: [0, 1],
    observeOnly: true,
  },
  {
    id: 'controls',
    messageKey: 'tutorial.controlsIntro',
    digits: INTRO_MATRIX,
    columns: 9,
    targets: [0, 1],
    observeOnly: true,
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
    digits: [2, 9, 4, 6, 8, 1],
    columns: 6,
    targets: [0, 4],
    preCrossed: [1, 2, 3],
  },
  {
    id: 'wrap',
    messageKey: 'tutorial.wrapRows',
    digits: WRAP_MATRIX,
    columns: 5,
    targets: [14, 15],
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