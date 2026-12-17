import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { setMatchFxEnabled } from './matchFx';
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
/** Keep the second digit in the tapped color long enough to see it before the cross. */
const MATCH_FLASH_MS = 160;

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
  const cellsRef = useRef(cells);
  cellsRef.current = cells;
  const hintStep = useRef(0);
  const resolvingMatch = useRef(false);
  const matchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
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
    if (matchTimer.current) {
      clearTimeout(matchTimer.current);
      matchTimer.current = null;
    }
    resolvingMatch.current = false;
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
    if (matchTimer.current) {
      clearTimeout(matchTimer.current);
      matchTimer.current = null;
    }
    resolvingMatch.current = false;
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
    if (busyRef.current || resolvingMatch.current) {
      return;
    }
    const prev = cellsRef.current;
    const target = prev.find((cell) => cell.id === cellId);
    if (!target || target.crossed) {
      return;
    }

    const selected = prev.filter((cell) => cell.selected && !cell.crossed);
    const clearedHints = prev.map((cell) => ({ ...cell, hinted: false }));

    const apply = (next: DigitCell[]) => {
      cellsRef.current = next;
      setCells(next);
    };

    if (selected.length === 1 && selected[0].id === cellId) {
      apply(clearedHints.map((cell) => ({ ...cell, selected: false })));
      return;
    }

    if (selected.length === 1 && canCross(clearedHints, selected[0], target)) {
      const first = selected[0];
      pushHistory({ cells: cloneCells(prev), stage, columns, nameWidth });
      const pairIds = [first.id, target.id];
      apply(
        clearedHints.map((cell) => ({
          ...cell,
          selected: pairIds.includes(cell.id),
        })),
      );
      resolvingMatch.current = true;
      matchTimer.current = setTimeout(() => {
        matchTimer.current = null;
        setCells((current) => {
          const stillOpen = pairIds.every((id) =>
            current.some((cell) => cell.id === id && !cell.crossed),
          );
          if (!stillOpen) {
            cellsRef.current = current;
            resolvingMatch.current = false;
            return current;
          }
          const next = current.map((cell) =>
            pairIds.includes(cell.id)
              ? { ...cell, crossed: true, selected: false, hinted: false }
              : { ...cell, selected: false, hinted: false },
          );
          cellsRef.current = next;
          setNoMoves(findMatches(next).length === 0);
          resolvingMatch.current = false;
          return next;
        });
      }, MATCH_FLASH_MS);
      return;
    }

    apply(
      clearedHints.map((cell) => ({
        ...cell,
        selected: cell.id === cellId,
      })),
    );
  }, [columns, nameWidth, pushHistory, stage]);

  const cancelMatchFlash = useCallback(() => {
    if (matchTimer.current) {
      clearTimeout(matchTimer.current);
      matchTimer.current = null;
    }
    resolvingMatch.current = false;
  }, []);

  useEffect(() => cancelMatchFlash, [cancelMatchFlash]);

  const hint = useCallback((): HintOutcome => {
    if (busyRef.current || resolvingMatch.current) {
      return 'no-moves';
    }
    const cells = cellsRef.current;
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
    const pair = matches[hintStep.current % matches.length];
    hintStep.current += 1;
    const [a, b] = pair;
    setCells((prev) =>
      prev.map((cell) => ({
        ...cell,
        hinted: cell.id === a.id || cell.id === b.id,
        selected: false,
      })),
    );
    return 'shown';
  }, []);

  const autoFillAll = useCallback(async () => {
    if (busyRef.current || resolvingMatch.current) {
      return;
    }
    busyRef.current = true;
    setMatchFxEnabled(false);
    setBusy(true);
    setBusyProgress(0);
    await wait(32);

    try {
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
        if (frames.length % 40 === 0) {
          setBusyProgress(Math.min(0.08, frames.length / 800));
          // eslint-disable-next-line no-await-in-loop
          await wait(0);
        }
      }

      if (frames.length === 0) {
        setNoMoves(true);
        setBusyProgress(0);
        return;
      }

      pushHistory({ cells: startCells, stage, columns, nameWidth });

      // Paint in chunks so a full row finishes in about a second, not one frame per pair.
      const frameGap = 32;
      const steps = Math.max(1, Math.round(800 / frameGap));
      const chunk = Math.max(1, Math.ceil(frames.length / steps));
      for (let i = 0; i < frames.length; i += chunk) {
        const index = Math.min(frames.length - 1, i + chunk - 1);
        setCells(frames[index]);
        setBusyProgress((index + 1) / frames.length);
        // eslint-disable-next-line no-await-in-loop
        await wait(frameGap);
      }

      setNoMoves(true);
      setBusyProgress(1);
    } finally {
      busyRef.current = false;
      setBusy(false);
      setMatchFxEnabled(true);
    }
  }, [cells, columns, nameWidth, pushHistory, stage]);

  const rewriteRemaining = useCallback(() => {
    if (busyRef.current || resolvingMatch.current) {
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
    if (busyRef.current || resolvingMatch.current) {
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
    if (busyRef.current || resolvingMatch.current) {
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
    if (busyRef.current || resolvingMatch.current) {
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
    autoFillAll,
    rewriteRemaining,
    undo,
    redo,
    clearBoard,
    finishIfDone,
  };
}
