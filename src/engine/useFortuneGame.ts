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
/** Brief pink flash on the second digit before crossing; next tap flushes immediately. */
const MATCH_FLASH_MS = 45;

type InitialRestore = FortuneInput &
  GameSnapshot & {
    sheetPairsStart?: number;
  };

function buildInitialState(initial?: InitialRestore) {
  if (!initial) {
    return null;
  }
  const cols = initialBoardColumns(initial.age);
  const inferredNameWidth =
    typeof initial.nameWidth === 'boolean'
      ? initial.nameWidth
      : initial.columns !== cols && initial.columns === letterCount(initial.name);
  const next = initial.cells.map((cell) =>
    cell.selected || cell.hinted ? { ...cell, selected: false, hinted: false } : cell,
  );
  return {
    cells: next,
    stage: initial.stage,
    columns: initial.columns,
    ageColumns: cols,
    name: initial.name.trim(),
    nameWidth: inferredNameWidth,
    sheetEpoch: Math.max(0, initial.stage),
    sheetLiveStart: next.filter((cell) => !cell.crossed).length,
    sheetPairsStart:
      typeof initial.sheetPairsStart === 'number'
        ? initial.sheetPairsStart
        : findMatches(next).length,
    noMoves: findMatches(next).length === 0,
  };
}

export function useFortuneGame(initial?: InitialRestore) {
  const seed = useRef<ReturnType<typeof buildInitialState> | undefined>(undefined);
  if (seed.current === undefined) {
    seed.current = buildInitialState(initial);
  }
  const s = seed.current;
  const [cells, setCells] = useState<DigitCell[]>(() => s?.cells ?? []);
  const [stage, setStage] = useState(() => s?.stage ?? 1);
  const [columns, setColumns] = useState(() => s?.columns ?? 10);
  /** Width from age (1…age digits). Keep until age-width boards have no crosses left. */
  const [ageColumns, setAgeColumns] = useState(() => s?.ageColumns ?? 10);
  const [name, setName] = useState(() => s?.name ?? '');
  const [history, setHistory] = useState<GameSnapshot[]>([]);
  const [future, setFuture] = useState<GameSnapshot[]>([]);
  const [complete, setComplete] = useState(false);
  const [noMoves, setNoMoves] = useState(() => s?.noMoves ?? false);
  const [busy, setBusy] = useState(false);
  const [busyProgress, setBusyProgress] = useState(0);
  const [busyAutoPairsTotal, setBusyAutoPairsTotal] = useState(0);
  const [busyAutoPairsDone, setBusyAutoPairsDone] = useState(0);
  const [nameWidth, setNameWidth] = useState(() => s?.nameWidth ?? false);
  const [sheetEpoch, setSheetEpoch] = useState(() => s?.sheetEpoch ?? 0);
  const [sheetLiveStart, setSheetLiveStart] = useState(() => s?.sheetLiveStart ?? 0);
  const [sheetPairsStart, setSheetPairsStart] = useState(() => s?.sheetPairsStart ?? 0);
  const busyRef = useRef(false);
  const cellsRef = useRef(cells);
  // Do not copy `cells` into the ref during render. A tap can update the ref while React is
  // still rendering the previous board, and that copy would wipe the first selected digit.
  const commitCells = useCallback((next: DigitCell[]) => {
    cellsRef.current = next;
    setCells(next);
  }, []);
  const patchCells = useCallback((recipe: (prev: DigitCell[]) => DigitCell[]) => {
    setCells((prev) => {
      const next = recipe(prev);
      cellsRef.current = next;
      return next;
    });
  }, []);
  const hintStep = useRef(0);
  const pendingMatchRef = useRef<{
    pairIds: [string, string];
    timer: ReturnType<typeof setTimeout>;
  } | null>(null);
  const cancelMatchFlash = useCallback(() => {
    const pending = pendingMatchRef.current;
    if (pending) {
      clearTimeout(pending.timer);
      pendingMatchRef.current = null;
    }
  }, []);
  const flushPendingMatch = useCallback(() => {
    const pending = pendingMatchRef.current;
    if (!pending) {
      return false;
    }
    clearTimeout(pending.timer);
    pendingMatchRef.current = null;
    const [aId, bId] = pending.pairIds;
    const current = cellsRef.current;
    const stillOpen =
      current.some((cell) => cell.id === aId && !cell.crossed) &&
      current.some((cell) => cell.id === bId && !cell.crossed);
    if (!stillOpen) {
      return false;
    }
    const next = current.map((cell) => {
      if (cell.id === aId || cell.id === bId) {
        return { ...cell, crossed: true, selected: false, hinted: false };
      }
      if (cell.selected || cell.hinted) {
        return { ...cell, selected: false, hinted: false };
      }
      return cell;
    });
    commitCells(next);
    setNoMoves(findMatches(next).length === 0);
    return true;
  }, [commitCells]);
  const snapshotRef = useRef<GameSnapshot>({
    cells,
    stage,
    columns,
    nameWidth,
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
    cells,
    stage,
    columns,
    nameWidth,
  };

  const matches = useMemo(() => findMatches(cells), [cells]);

  const start = useCallback((input: FortuneInput) => {
    cancelMatchFlash();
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
    const board = buildBoard(digits, cols, 1);
    commitCells(board);
    setSheetEpoch(0);
    setSheetLiveStart(board.filter((cell) => !cell.crossed).length);
    setSheetPairsStart(findMatches(board).length);
  }, [cancelMatchFlash, commitCells]);

  const restore = useCallback((input: FortuneInput & GameSnapshot & { sheetPairsStart?: number }) => {
    cancelMatchFlash();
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
    commitCells(next);
    setSheetEpoch(Math.max(0, input.stage));
    setSheetLiveStart(next.filter((cell) => !cell.crossed).length);
    setSheetPairsStart(
      typeof input.sheetPairsStart === 'number' ? input.sheetPairsStart : findMatches(next).length,
    );
    setNoMoves(findMatches(next).length === 0);
  }, [cancelMatchFlash, commitCells]);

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

  const applySnapshot = useCallback((snap: GameSnapshot, opts?: { fx?: boolean }) => {
    const playFx = opts?.fx !== false;
    if (!playFx) {
      setMatchFxEnabled(false);
    }
    const next = cloneCells(snap.cells).map((cell) => ({
      ...cell,
      selected: false,
      hinted: false,
    }));
    commitCells(next);
    setStage(snap.stage);
    setColumns(snap.columns);
    setNameWidth(Boolean(snap.nameWidth));
    setComplete(false);
    setNoMoves(findMatches(next).length === 0);
    if (!playFx) {
      requestAnimationFrame(() => {
        if (!busyRef.current) {
          setMatchFxEnabled(true);
        }
      });
    }
  }, [commitCells]);

  const selectCell = useCallback((cellId: string) => {
    if (busyRef.current) {
      return;
    }
    const pending = pendingMatchRef.current;
    if (pending) {
      const tappedPending = pending.pairIds[0] === cellId || pending.pairIds[1] === cellId;
      flushPendingMatch();
      if (tappedPending) {
        return;
      }
    }
    const prev = cellsRef.current;
    const target = prev.find((cell) => cell.id === cellId);
    if (!target || target.crossed) {
      return;
    }

    const selected = prev.filter((cell) => cell.selected && !cell.crossed);

    if (selected.length === 1 && selected[0].id === cellId) {
      commitCells(
        prev.map((cell) =>
          cell.selected || cell.hinted ? { ...cell, selected: false, hinted: false } : cell,
        ),
      );
      return;
    }

    if (selected.length === 1 && canCross(prev, selected[0], target)) {
      const first = selected[0];
      pushHistory({ cells: cloneCells(prev), stage, columns, nameWidth });
      const pairIds: [string, string] = [first.id, target.id];
      commitCells(
        prev.map((cell) => {
          const isPair = cell.id === pairIds[0] || cell.id === pairIds[1];
          if (cell.selected === isPair && !cell.hinted) {
            return cell;
          }
          return { ...cell, selected: isPair, hinted: false };
        }),
      );
      const timer = setTimeout(() => {
        flushPendingMatch();
      }, MATCH_FLASH_MS);
      pendingMatchRef.current = { pairIds, timer };
      return;
    }

    commitCells(
      prev.map((cell) => {
        const nextSelected = cell.id === cellId;
        if (cell.selected === nextSelected && !cell.hinted) {
          return cell;
        }
        return { ...cell, selected: nextSelected, hinted: false };
      }),
    );
  }, [columns, commitCells, flushPendingMatch, nameWidth, pushHistory, stage]);

  useEffect(() => cancelMatchFlash, [cancelMatchFlash]);

  const hint = useCallback((): HintOutcome => {
    if (busyRef.current) {
      return 'no-moves';
    }
    flushPendingMatch();
    const current = cellsRef.current;
    const selected = current.find((cell) => cell.selected && !cell.crossed);
    if (selected) {
      const partnerIds = partnerIdsFor(current, selected.id);
      if (partnerIds.length > 0) {
        const partnerSet = new Set(partnerIds);
        commitCells(
          current.map((cell) => {
            const nextHinted = partnerSet.has(cell.id);
            const nextSelected = cell.id === selected.id;
            if (cell.hinted === nextHinted && cell.selected === nextSelected) {
              return cell;
            }
            return { ...cell, hinted: nextHinted, selected: nextSelected };
          }),
        );
        return 'shown';
      }
    }
    const cleared = current.map((cell) =>
      cell.selected || cell.hinted ? { ...cell, selected: false, hinted: false } : cell,
    );
    const available = findMatches(cleared);
    if (available.length === 0) {
      setNoMoves(true);
      return 'no-moves';
    }
    const pair = available[hintStep.current % available.length];
    hintStep.current += 1;
    const [a, b] = pair;
    commitCells(
      cleared.map((cell) => {
        const nextHinted = cell.id === a.id || cell.id === b.id;
        if (cell.hinted === nextHinted && !cell.selected) {
          return cell;
        }
        return { ...cell, hinted: nextHinted, selected: false };
      }),
    );
    return 'shown';
  }, [commitCells, flushPendingMatch]);

  const autoFillAll = useCallback(async () => {
    if (busyRef.current) {
      return;
    }
    flushPendingMatch();
    busyRef.current = true;
    setMatchFxEnabled(false);
    setBusy(true);
    setBusyProgress(0);
    setBusyAutoPairsTotal(0);
    setBusyAutoPairsDone(0);
    await wait(32);

    try {
      const startCells = cloneCells(cellsRef.current);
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
        if (frames.length % 12 === 0) {
          setBusyAutoPairsDone(frames.length);
          setBusyProgress(Math.min(0.18, frames.length / 500));
          // eslint-disable-next-line no-await-in-loop
          await wait(0);
        }
      }

      if (frames.length === 0) {
        setNoMoves(true);
        setBusyProgress(0);
        setBusyAutoPairsTotal(0);
        setBusyAutoPairsDone(0);
        return;
      }

      const pairTotal = frames.length;
      setBusyAutoPairsTotal(pairTotal);
      setBusyAutoPairsDone(0);
      setBusyProgress(0.2);

      pushHistory({ cells: startCells, stage, columns, nameWidth });

      // Paint in chunks so a full row finishes in about a second, not one frame per pair.
      const frameGap = 32;
      const steps = Math.max(1, Math.round(800 / frameGap));
      const chunk = Math.max(1, Math.ceil(frames.length / steps));
      for (let i = 0; i < frames.length; i += chunk) {
        const index = Math.min(frames.length - 1, i + chunk - 1);
        const done = index + 1;
        commitCells(frames[index]);
        setBusyAutoPairsDone(done);
        setBusyProgress(0.2 + (0.8 * done) / pairTotal);
        // eslint-disable-next-line no-await-in-loop
        await wait(frameGap);
      }

      setNoMoves(true);
      setBusyProgress(1);
      setBusyAutoPairsDone(pairTotal);
    } finally {
      busyRef.current = false;
      setBusy(false);
      setBusyAutoPairsTotal(0);
      setBusyAutoPairsDone(0);
      setMatchFxEnabled(true);
    }
  }, [columns, commitCells, flushPendingMatch, nameWidth, pushHistory, stage]);

  const rewriteRemaining = useCallback(() => {
    if (busyRef.current) {
      return;
    }
    flushPendingMatch();
    const current = cellsRef.current;
    const digits = liveCells(current).map((cell) => cell.value);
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

    // Leftover count is already known. If the rewritten sheet has no pairs, the
    // fortune is done: skip painting that sheet and open the answer.
    if (findMatches(nextBoard).length === 0) {
      setComplete(true);
      setNoMoves(false);
      return;
    }

    pushHistory({ cells: cloneCells(current), stage, columns, nameWidth });
    commitCells(nextBoard);
    setColumns(nextColumns);
    setNameWidth(nextNameWidth);
    setStage((value) => value + 1);
    setSheetEpoch((value) => value + 1);
    setSheetLiveStart(nextBoard.filter((cell) => !cell.crossed).length);
    setSheetPairsStart(findMatches(nextBoard).length);
    setNoMoves(false);
  }, [ageColumns, columns, commitCells, flushPendingMatch, name, nameWidth, pushHistory, stage]);

  const undo = useCallback(() => {
    if (busyRef.current) {
      return;
    }
    flushPendingMatch();
    if (cellsRef.current.some((cell) => cell.selected && !cell.crossed)) {
      patchCells((prev) => {
        const cleared = prev.map((cell) =>
          cell.selected || cell.hinted ? { ...cell, selected: false, hinted: false } : cell,
        );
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
      applySnapshot(last, { fx: false });
      return prev.slice(0, -1);
    });
  }, [applySnapshot, flushPendingMatch, patchCells]);

  const redo = useCallback(() => {
    if (busyRef.current) {
      return;
    }
    flushPendingMatch();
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
      applySnapshot(next, { fx: false });
      return prev.slice(1);
    });
  }, [applySnapshot, flushPendingMatch]);

  const clearBoard = useCallback(() => {
    if (busyRef.current) {
      return;
    }
    cancelMatchFlash();
    patchCells((prev) => {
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
  }, [cancelMatchFlash, columns, nameWidth, patchCells, pushHistory, stage]);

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
    sheetEpoch,
    sheetLiveStart,
    sheetPairsStart,
    complete,
    noMoves,
    busy,
    busyProgress,
    busyAutoPairsTotal,
    busyAutoPairsDone,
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
