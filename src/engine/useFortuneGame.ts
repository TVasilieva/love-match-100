import { useCallback, useMemo, useRef, useState } from 'react';
import { buildFortuneDigits, initialBoardColumns, letterCount, nameLetters } from './digits';
import {
  DigitCell,
  buildBoard,
  canCross,
  findMatches,
  firstMatch,
  liveCells,
  partnerIdsFor,
} from './matching';

export type HintOutcome = 'shown' | 'no-partner' | 'no-moves';

export type FortuneInput = {
  name: string;
  age: number;
  birthDate: Date;
};

export type GameSnapshot = {
  cells: DigitCell[];
  stage: number;
  columns: number;
  /** True when row width follows the person's name letter count. */
  nameWidth?: boolean;
};

function cloneCells(cells: DigitCell[]): DigitCell[] {
  return cells.map((cell) => ({ ...cell }));
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function useFortuneGame() {
  const [cells, setCells] = useState<DigitCell[]>([]);
  const [stage, setStage] = useState(1);
  const [columns, setColumns] = useState(10);
  /** Width from age (1…age digits). Keep until age-width boards have no crosses left. */
  const [ageColumns, setAgeColumns] = useState(10);
  const [name, setName] = useState('');
  const [history, setHistory] = useState<GameSnapshot[]>([]);
  const [future, setFuture] = useState<GameSnapshot[]>([]);
  const [complete, setComplete] = useState(false);
  const [noMoves, setNoMoves] = useState(false);
  const [busy, setBusy] = useState(false);
  const [busyProgress, setBusyProgress] = useState(0);
  const [nameWidth, setNameWidth] = useState(false);
  const busyRef = useRef(false);
  const snapshotRef = useRef<GameSnapshot>({
    cells: [],
    stage: 1,
    columns: 10,
    nameWidth: false,
  });

  const remainingDigits = useMemo(
    () => liveCells(cells).map((cell) => cell.value),
    [cells],
  );
  const columnLetters = useMemo(() => {
    if (!nameWidth) {
      return [];
    }
    const letters = nameLetters(name);
    while (letters.length < columns) {
      letters.push('');
    }
    return letters.slice(0, columns);
  }, [columns, name, nameWidth]);

  snapshotRef.current = {
    cells: cloneCells(cells),
    stage,
    columns,
    nameWidth,
  };

  const matches = useMemo(() => findMatches(cells), [cells]);

  const start = useCallback((input: FortuneInput) => {
    const digits = buildFortuneDigits(input.birthDate);
    const cols = initialBoardColumns(input.age);
    setName(input.name.trim());
    setAgeColumns(cols);
    setColumns(cols);
    setStage(1);
    setComplete(false);
    setNoMoves(false);
    setBusy(false);
    setBusyProgress(0);
    setNameWidth(false);
    busyRef.current = false;
    setHistory([]);
    setFuture([]);
    setCells(buildBoard(digits, cols, 1));
  }, []);

  const restore = useCallback((input: FortuneInput & GameSnapshot) => {
    const cols = initialBoardColumns(input.age);
    setName(input.name.trim());
    setAgeColumns(cols);
    setColumns(input.columns);
    setStage(input.stage);
    setComplete(false);
    setHistory([]);
    setFuture([]);
    const inferredNameWidth =
      typeof input.nameWidth === 'boolean'
        ? input.nameWidth
        : input.columns !== cols && input.columns === letterCount(input.name);
    setNameWidth(inferredNameWidth);
    const next = cloneCells(input.cells).map((cell) => ({
      ...cell,
      selected: false,
      hinted: false,
    }));
    setCells(next);
    setNoMoves(findMatches(next).length === 0);
  }, []);

  const getSnapshot = useCallback(
    (): GameSnapshot => ({
      cells: cloneCells(cells),
      stage,
      columns,
      nameWidth,
    }),
    [cells, columns, nameWidth, stage],
  );

  const pushHistory = useCallback((next: GameSnapshot) => {
    setHistory((prev) => [...prev, next].slice(-80));
    setFuture([]);
  }, []);

  const applySnapshot = useCallback((snap: GameSnapshot) => {
    const next = cloneCells(snap.cells).map((cell) => ({
      ...cell,
      selected: false,
      hinted: false,
    }));
    setCells(next);
    setStage(snap.stage);
    setColumns(snap.columns);
    setNameWidth(Boolean(snap.nameWidth));
    setComplete(false);
    setNoMoves(findMatches(next).length === 0);
  }, []);

  const selectCell = useCallback((cellId: string) => {
    if (busyRef.current) {
      return;
    }
    setCells((prev) => {
      const target = prev.find((cell) => cell.id === cellId);
      if (!target || target.crossed) {
        return prev;
      }

      const selected = prev.filter((cell) => cell.selected);
      const clearedHints = prev.map((cell) => ({ ...cell, hinted: false }));

      if (selected.length === 1 && selected[0].id === cellId) {
        return clearedHints.map((cell) => ({ ...cell, selected: false }));
      }

      if (selected.length === 0) {
        return clearedHints.map((cell) => ({
          ...cell,
          selected: cell.id === cellId,
        }));
      }

      const first = selected[0];
      const second = target;
      if (canCross(clearedHints, first, second)) {
        pushHistory({ cells: cloneCells(prev), stage, columns, nameWidth });
        const next = clearedHints.map((cell) => {
          if (cell.id === first.id || cell.id === second.id) {
            return { ...cell, crossed: true, selected: false };
          }
          return { ...cell, selected: false };
        });
        setNoMoves(findMatches(next).length === 0);
        return next;
      }

      return clearedHints.map((cell) => ({
        ...cell,
        selected: cell.id === cellId,
      }));
    });
  }, [columns, nameWidth, pushHistory, stage]);

  const hint = useCallback((): HintOutcome => {
    if (busyRef.current) {
      return 'no-moves';
    }
    const selected = cells.find((cell) => cell.selected && !cell.crossed);
    if (selected) {
      const partnerIds = partnerIdsFor(cells, selected.id);
      if (partnerIds.length === 0) {
        setCells((prev) => prev.map((cell) => ({ ...cell, hinted: false })));
        return 'no-partner';
      }
      const partnerSet = new Set(partnerIds);
      setCells((prev) =>
        prev.map((cell) => ({
          ...cell,
          hinted: partnerSet.has(cell.id),
          selected: cell.id === selected.id,
        })),
      );
      return 'shown';
    }
    const matches = findMatches(cells);
    if (matches.length === 0) {
      setNoMoves(true);
      return 'no-moves';
    }
    const pair = matches[Math.floor(Math.random() * matches.length)];
    const [a, b] = pair;
    setCells((prev) =>
      prev.map((cell) => ({
        ...cell,
        hinted: cell.id === a.id || cell.id === b.id,
        selected: false,
      })),
    );
    return 'shown';
  }, [cells]);

  const autoFillOnce = useCallback(() => {
    if (busyRef.current) {
      return;
    }
    setCells((prev) => {
      const pair = firstMatch(prev);
      if (!pair) {
        setNoMoves(true);
        return prev;
      }
      pushHistory({ cells: cloneCells(prev), stage, columns, nameWidth });
      const [a, b] = pair;
      const next = prev.map((cell) => {
        if (cell.id === a.id || cell.id === b.id) {
          return { ...cell, crossed: true, selected: false, hinted: false };
        }
        return { ...cell, selected: false, hinted: false };
      });
      setNoMoves(findMatches(next).length === 0);
      return next;
    });
  }, [columns, nameWidth, pushHistory, stage]);

  const autoFillAll = useCallback(async () => {
    if (busyRef.current) {
      return;
    }
    busyRef.current = true;
    setBusy(true);
    setBusyProgress(0);
    // Let React paint the busy overlay before heavy matching work.
    await wait(64);

    const startCells = cloneCells(cells);
    let current = cloneCells(startCells);
    const frames: DigitCell[][] = [];
    while (true) {
      const pair = firstMatch(current);
      if (!pair) {
        break;
      }
      const [a, b] = pair;
      current = current.map((cell) =>
        cell.id === a.id || cell.id === b.id
          ? { ...cell, crossed: true, selected: false, hinted: false }
          : { ...cell, selected: false, hinted: false },
      );
      frames.push(cloneCells(current));
      // Periodic yield so the spinner keeps animating on large boards.
      if (frames.length % 12 === 0) {
        setBusyProgress(Math.min(0.12, frames.length / 400));
        // eslint-disable-next-line no-await-in-loop
        await wait(16);
      }
    }

    if (frames.length === 0) {
      setNoMoves(true);
      busyRef.current = false;
      setBusy(false);
      setBusyProgress(0);
      return;
    }

    pushHistory({ cells: startCells, stage, columns, nameWidth });

    const stepMs = frames.length > 40 ? 28 : frames.length > 20 ? 45 : 70;
    for (let i = 0; i < frames.length; i += 1) {
      setCells(frames[i]);
      setBusyProgress((i + 1) / frames.length);
      // Yield so React can paint each step.
      // eslint-disable-next-line no-await-in-loop
      await wait(stepMs);
    }

    setNoMoves(true);
    busyRef.current = false;
    setBusy(false);
    setBusyProgress(1);
  }, [cells, columns, nameWidth, pushHistory, stage]);

  const rewriteRemaining = useCallback(() => {
    if (busyRef.current) {
      return;
    }
    const digits = remainingDigits;
    if (digits.length === 0) {
      setComplete(true);
      setNoMoves(false);
      return;
    }

    // Keep age-based width while those boards still have pairs to cross.
    // Switch to name letter-count width only when an age-width board has none.
    const ageBoard = buildBoard(digits, ageColumns, stage + 1);
    const ageHasCrosses = findMatches(ageBoard).length > 0;
    let nextColumns = ageColumns;
    let nextBoard = ageBoard;
    let nextNameWidth = false;
    if (!ageHasCrosses) {
      nextColumns = letterCount(name);
      nextBoard = buildBoard(digits, nextColumns, stage + 1);
      nextNameWidth = true;
    }

    pushHistory({ cells: cloneCells(cells), stage, columns, nameWidth });
    setCells(nextBoard);
    setColumns(nextColumns);
    setNameWidth(nextNameWidth);
    setStage((value) => value + 1);

    if (findMatches(nextBoard).length === 0) {
      setComplete(true);
      setNoMoves(false);
      return;
    }

    setNoMoves(false);
  }, [ageColumns, cells, columns, name, nameWidth, pushHistory, remainingDigits, stage]);

  const undo = useCallback(() => {
    if (busyRef.current) {
      return;
    }
    if (snapshotRef.current.cells.some((cell) => cell.selected && !cell.crossed)) {
      setCells((prev) => {
        const cleared = prev.map((cell) => ({ ...cell, selected: false, hinted: false }));
        snapshotRef.current = { ...snapshotRef.current, cells: cleared };
        return cleared;
      });
      return;
    }
    setHistory((prev) => {
      const last = prev[prev.length - 1];
      if (!last) {
        return prev;
      }
      const current = snapshotRef.current;
      setFuture((fwd) =>
        [
          {
            cells: cloneCells(current.cells),
            stage: current.stage,
            columns: current.columns,
            nameWidth: current.nameWidth,
          },
          ...fwd,
        ].slice(0, 80),
      );
      applySnapshot(last);
      return prev.slice(0, -1);
    });
  }, [applySnapshot]);

  const redo = useCallback(() => {
    if (busyRef.current) {
      return;
    }
    setFuture((prev) => {
      const next = prev[0];
      if (!next) {
        return prev;
      }
      const current = snapshotRef.current;
      setHistory((hist) =>
        [
          ...hist,
          {
            cells: cloneCells(current.cells),
            stage: current.stage,
            columns: current.columns,
            nameWidth: current.nameWidth,
          },
        ].slice(-80),
      );
      applySnapshot(next);
      return prev.slice(1);
    });
  }, [applySnapshot]);

  const clearBoard = useCallback(() => {
    if (busyRef.current) {
      return;
    }
    setCells((prev) => {
      pushHistory({ cells: cloneCells(prev), stage, columns, nameWidth });
      const next = prev.map((cell) => ({
        ...cell,
        crossed: false,
        selected: false,
        hinted: false,
      }));
      setComplete(false);
      setNoMoves(findMatches(next).length === 0);
      return next;
    });
  }, [columns, nameWidth, pushHistory, stage]);

  const finishIfDone = useCallback(() => {
    if (remainingDigits.length === 0) {
      setComplete(true);
      return;
    }
    if (noMoves) {
      rewriteRemaining();
    }
  }, [noMoves, remainingDigits.length, rewriteRemaining]);

  return {
    cells,
    stage,
    columns,
    name,
    nameWidth,
    columnLetters,
    remainingDigits,
    remainingCount: remainingDigits.length,
    matchesCount: matches.length,
    complete,
    noMoves,
    busy,
    busyProgress,
    canUndo: (history.length > 0 || cells.some((cell) => cell.selected && !cell.crossed)) && !busy,
    canRedo: future.length > 0 && !busy,
    start,
    restore,
    getSnapshot,
    selectCell,
    hint,
    autoFillOnce,
    autoFillAll,
    rewriteRemaining,
    undo,
    redo,
    clearBoard,
    finishIfDone,
  };
}
