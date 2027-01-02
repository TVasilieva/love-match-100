import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated as RNAnimated,
  Easing,
  GestureResponderEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { chunkRows } from '../../engine/digits';
import { DigitCell as DigitCellModel } from '../../engine/matching';
import { colors, radii, spacing } from '../../theme';
import { HoverPress, isHovered } from '../../theme/press';
import { IconEye, IconStar } from '../ui/Icons';
import { DigitCell } from './DigitCell';
import { frameHintPair } from './hintFrame';

const GRID_PAD = 8;
const BOARD_PAD = 8;
/** Never open the board with digit buttons smaller than this (px) — matches step 2 size. */
const MIN_OPEN_CELL_PX = 40;
/** Bounded pinch-zoom range: user-triggered only (never on scroll/tap). */
const MIN_ZOOM_SCALE = 0.6;
const MAX_ZOOM_SCALE = 1.45;
/** Google Maps one-finger zoom: tap, then tap-and-hold, then vertical drag. */
const QUICK_ZOOM_DOUBLE_TAP_MS = 320;
const QUICK_ZOOM_MAX_TAP_DIST = 36;
const QUICK_ZOOM_TAP_MAX_MS = 280;
const QUICK_ZOOM_ACTIVATE_DIST = 8;
/** exp(translationY * k): drag down zooms in, drag up zooms out, reverse stays smooth. */
const QUICK_ZOOM_EXP_SENSITIVITY = 0.0024;

/** Scale so the scaled board plus BOARD_PAD fits inside the viewport (worklet-safe twin below). */
function viewportFitScale(
  viewportW: number,
  viewportH: number,
  contentW: number,
  contentH: number,
) {
  if (!viewportW || !viewportH || !contentW || !contentH) {
    return 1;
  }
  const inset = BOARD_PAD * 2;
  const fitW = (viewportW - inset) / contentW;
  const fitH = (viewportH - inset) / contentH;
  return Math.min(1, fitW, fitH);
}

/** Smallest scale that still shows the full board inside the viewport (no empty zoom-out). */
function minZoomScaleForViewport(
  viewportW: number,
  viewportH: number,
  contentW: number,
  contentH: number,
  startScale: number,
) {
  if (!viewportW || !viewportH || !contentW || !contentH) {
    return Math.min(startScale, MIN_ZOOM_SCALE);
  }
  const fit = viewportFitScale(viewportW, viewportH, contentW, contentH);
  return Math.min(startScale, fit);
}

function axisOverflow(viewSize: number, scaledContentSize: number) {
  'worklet';
  return scaledContentSize - viewSize;
}

function axisFits(viewSize: number, scaledContentSize: number) {
  'worklet';
  return axisOverflow(viewSize, scaledContentSize) <= 0;
}

function isQuickZoomSecondTap(
  now: number,
  x: number,
  y: number,
  lastAt: number,
  lastX: number,
  lastY: number,
) {
  'worklet';
  if (lastAt <= 0) {
    return false;
  }
  if (now - lastAt > QUICK_ZOOM_DOUBLE_TAP_MS) {
    return false;
  }
  return Math.hypot(x - lastX, y - lastY) <= QUICK_ZOOM_MAX_TAP_DIST;
}
const SCROLL_TRACK_INSET = 12;
const EMPTY_IDS: string[] = [];

type WheelNode = {
  addEventListener: (
    type: 'wheel' | 'scroll',
    listener:
      | ((event: { preventDefault: () => void; deltaY: number }) => void)
      | (() => void),
    options?: { passive?: boolean },
  ) => void;
  removeEventListener: (
    type: 'wheel' | 'scroll',
    listener:
      | ((event: { preventDefault: () => void; deltaY: number }) => void)
      | (() => void),
  ) => void;
  scrollLeft: number;
  scrollTop: number;
};

/** Web overflow:hidden can still scroll when a hinted cell is focused or brought into view. */
function resetViewportScroll(node: unknown) {
  if (Platform.OS !== 'web' || !node) {
    return;
  }
  const target = node as WheelNode;
  if (target.scrollLeft) {
    target.scrollLeft = 0;
  }
  if (target.scrollTop) {
    target.scrollTop = 0;
  }
}

type Props = {
  cells: DigitCellModel[];
  columns: number;
  highlightIds?: string[];
  compact?: boolean;
  interactive?: boolean;
  /** Allow pan/zoom even when cell taps are disabled (e.g. tutorial step 1). */
  panZoomEnabled?: boolean;
  /** One letter per column when the board width follows the name. */
  columnLetters?: string[];
  lettersHidden?: boolean;
  onToggleLettersHidden?: () => void;
  /** Bumps when a hint should frame the highlighted pair on screen. */
  hintToken?: number;
  /** First game board: nudge scroll + zoom coach when the row is wider than the screen. */
  coachScroll?: boolean;
  /** Explicit coach demo mode: scroll only, zoom only, or both in sequence. */
  coachMode?: 'scroll' | 'zoom' | 'both';
  onCoachScrollDone?: () => void;
  /** Tutorial: shrink the whole board into the viewport (top-left), no wide overflow. */
  fitViewport?: boolean;
  /** Keep a small board at the top-left instead of centering it in a wide pane. */
  pinTopLeft?: boolean;
  onPress: (id: string) => void;
};

/** Scale uses the view center on web and Android. Inset converts that to the visual edge. */
function centerInset(size: number, scale: number) {
  'worklet';
  return (size * (1 - scale)) / 2;
}

function contentPoint(focal: number, translate: number, scale: number, size: number) {
  'worklet';
  return (focal - translate - centerInset(size, scale)) / (scale || 1);
}

function translateForPoint(
  focal: number,
  point: number,
  scale: number,
  size: number,
) {
  'worklet';
  return focal - centerInset(size, scale) - point * scale;
}

function clampAxis(
  visualPos: number,
  viewSize: number,
  scaledContentSize: number,
  fitMode: 'top' | 'center',
) {
  'worklet';
  if (axisFits(viewSize, scaledContentSize)) {
    if (fitMode === 'top') {
      return BOARD_PAD;
    }
    const centered = (viewSize - scaledContentSize) / 2;
    return Math.max(BOARD_PAD, Math.min(centered, viewSize - scaledContentSize - BOARD_PAD));
  }
  return Math.min(BOARD_PAD, Math.max(viewSize - scaledContentSize - BOARD_PAD, visualPos));
}

function clampBoard(
  nx: number,
  ny: number,
  scale: number,
  contentW: number,
  contentH: number,
  viewW: number,
  viewH: number,
  pinTopLeft = false,
) {
  'worklet';
  const ox = centerInset(contentW, scale);
  const oy = centerInset(contentH, scale);
  const sw = contentW * scale;
  const sh = contentH * scale;
  let visualX = nx + ox;
  let visualY = ny + oy;
  visualX = clampAxis(visualX, viewW, sw, pinTopLeft ? 'top' : 'center');
  visualY = clampAxis(visualY, viewH, sh, 'top');
  return { x: visualX - ox, y: visualY - oy };
}

function ScrollHint() {
  const shift = useRef(new RNAnimated.Value(0)).current;
  useEffect(() => {
    const loop = RNAnimated.loop(
      RNAnimated.sequence([
        RNAnimated.timing(shift, {
          toValue: 1,
          duration: 680,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        RNAnimated.timing(shift, {
          toValue: 0,
          duration: 520,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [shift]);
  const x = shift.interpolate({ inputRange: [0, 1], outputRange: [0, -28] });
  return (
    <View style={styles.scrollRow}>
      <RNAnimated.Text style={[styles.scrollArrow, { transform: [{ translateX: x }] }]}>←</RNAnimated.Text>
      <Text style={styles.scrollArrow}>→</Text>
    </View>
  );
}

function PinchHint() {
  const spread = useRef(new RNAnimated.Value(0)).current;
  useEffect(() => {
    const loop = RNAnimated.loop(
      RNAnimated.sequence([
        RNAnimated.timing(spread, {
          toValue: 1,
          duration: 680,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        RNAnimated.timing(spread, {
          toValue: 0,
          duration: 560,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [spread]);
  const aX = spread.interpolate({ inputRange: [0, 1], outputRange: [2, -12] });
  const aY = spread.interpolate({ inputRange: [0, 1], outputRange: [-2, 8] });
  const bX = spread.interpolate({ inputRange: [0, 1], outputRange: [-2, 12] });
  const bY = spread.interpolate({ inputRange: [0, 1], outputRange: [2, -8] });
  return (
    <View style={styles.scrollRow}>
      <RNAnimated.View style={[styles.pinchDot, { transform: [{ translateX: aX }, { translateY: aY }] }]}>
        <Text style={styles.pinchArrow}>↙</Text>
      </RNAnimated.View>
      <RNAnimated.View style={[styles.pinchDot, { transform: [{ translateX: bX }, { translateY: bY }] }]}>
        <Text style={styles.pinchArrow}>↗</Text>
      </RNAnimated.View>
    </View>
  );
}

export function DigitBoard({
  cells,
  columns,
  highlightIds = EMPTY_IDS,
  compact = false,
  interactive = true,
  panZoomEnabled,
  columnLetters,
  lettersHidden = false,
  onToggleLettersHidden,
  hintToken = 0,
  coachScroll = false,
  coachMode,
  onCoachScrollDone,
  fitViewport = false,
  pinTopLeft = false,
  onPress,
}: Props) {
  const { t } = useTranslation();
  const { width: windowWidth } = useWindowDimensions();
  const canPanZoom = panZoomEnabled ?? interactive;
  const highlightSet = useMemo(() => new Set(highlightIds), [highlightIds]);
  const onPressRef = useRef(onPress);
  onPressRef.current = onPress;
  const interactiveRef = useRef(interactive);
  interactiveRef.current = interactive;
  const lastTapRef = useRef({ id: '', at: 0 });
  const tapBackupRef = useRef({ at: 0, x: 0, y: 0, moved: false });
  const blockCellPressRef = useRef(false);
  const unlockPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lockCellPress = useCallback(() => {
    if (unlockPressTimer.current) {
      clearTimeout(unlockPressTimer.current);
      unlockPressTimer.current = null;
    }
    blockCellPressRef.current = true;
  }, []);
  const unlockCellPressSoon = useCallback(() => {
    if (unlockPressTimer.current) {
      clearTimeout(unlockPressTimer.current);
    }
    unlockPressTimer.current = setTimeout(() => {
      blockCellPressRef.current = false;
      unlockPressTimer.current = null;
    }, 140);
  }, []);
  useEffect(
    () => () => {
      if (unlockPressTimer.current) {
        clearTimeout(unlockPressTimer.current);
      }
    },
    [],
  );
  const pressCell = useCallback((id?: string) => {
    if (blockCellPressRef.current || !id || !interactiveRef.current) {
      return;
    }
    const now = Date.now();
    if (lastTapRef.current.id === id && now - lastTapRef.current.at < 90) {
      return;
    }
    lastTapRef.current = { id, at: now };
    onPressRef.current(id);
  }, []);
  const rows = useMemo(() => chunkRows(cells, columns), [cells, columns]);
  const [viewport, setViewport] = useState({ w: 0, h: 0 });
  const [content, setContent] = useState({ w: 0, h: 0 });
  const [coachPhase, setCoachPhase] = useState<'none' | 'scroll' | 'zoom'>('none');
  const [coachRunId, setCoachRunId] = useState(0);
  const coachArmed = useRef(false);
  const coachTimers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fittedLayout = useRef({ w: 0, h: 0, contentW: 0, contentH: 0, cellSize: 0 });
  const viewportNode = useRef<WheelNode | null>(null);
  const cellSize = compact ? 38 : windowWidth < 400 ? 40 : 44;
  const cellMargin = Math.max(2, Math.round(cellSize * 0.06));
  const step = cellSize + cellMargin * 2;
  const showLetters = Boolean(columnLetters && columnLetters.length > 0);
  const letterRowHeight = showLetters ? Math.max(28, Math.round(cellSize * 0.72)) + cellMargin * 2 + 4 : 0;
  const boardWidth =
    columns * step +
    (onToggleLettersHidden ? step : 0) +
    GRID_PAD * 2;
  const boardHeight =
    rows.length * step +
    (showLetters ? letterRowHeight + 4 : 0) +
    GRID_PAD +
    16;
  const layout = useMemo(
    () =>
      StyleSheet.create({
        grid: {
          width: boardWidth,
          flexShrink: 0,
          flexDirection: 'column',
          alignItems: 'flex-start',
        },
        letterCell: {
          width: cellSize,
          height: Math.max(28, Math.round(cellSize * 0.72)),
          margin: cellMargin,
          flexShrink: 0,
        },
        letterText: {
          fontSize: Math.max(13, Math.round(cellSize * 0.38)),
        },
      }),
    [boardWidth, cellMargin, cellSize],
  );

  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const tx = useSharedValue(BOARD_PAD);
  const ty = useSharedValue(BOARD_PAD);
  const savedTx = useSharedValue(BOARD_PAD);
  const savedTy = useSharedValue(BOARD_PAD);
  const lastTapUpAt = useSharedValue(0);
  const lastTapUpX = useSharedValue(0);
  const lastTapUpY = useSharedValue(0);
  const tapDownAt = useSharedValue(0);
  const tapDownX = useSharedValue(0);
  const tapDownY = useSharedValue(0);
  const tapMoved = useSharedValue(false);
  const quickZoomPending = useSharedValue(false);
  const quickZoomActive = useSharedValue(false);
  const quickZoomStartScale = useSharedValue(1);
  const quickZoomStartTx = useSharedValue(BOARD_PAD);
  const quickZoomStartTy = useSharedValue(BOARD_PAD);
  const quickZoomFocalX = useSharedValue(0);
  const quickZoomFocalY = useSharedValue(0);
  const minScaleSv = useSharedValue(MIN_ZOOM_SCALE);
  const maxScaleSv = useSharedValue(MAX_ZOOM_SCALE);
  const pinTopLeftSv = useSharedValue(pinTopLeft ? 1 : 0);
  const viewWSv = useSharedValue(0);
  const viewHSv = useSharedValue(0);
  const contentWSv = useSharedValue(boardWidth);
  const contentHSv = useSharedValue(boardHeight);

  const clearCoachTimers = useCallback(() => {
    coachTimers.current.forEach((timer) => clearTimeout(timer));
    coachTimers.current = [];
  }, []);

  const hideCoach = useCallback(() => {
    clearCoachTimers();
    setCoachPhase('none');
  }, [clearCoachTimers]);

  const contentW = content.w || boardWidth;
  const contentH = content.h || boardHeight;

  useEffect(() => {
    viewWSv.value = viewport.w;
    viewHSv.value = viewport.h;
    contentWSv.value = contentW;
    contentHSv.value = contentH;
    pinTopLeftSv.value = pinTopLeft ? 1 : 0;
  }, [
    contentH,
    contentW,
    contentHSv,
    contentWSv,
    pinTopLeft,
    pinTopLeftSv,
    viewHSv,
    viewWSv,
    viewport.h,
    viewport.w,
  ]);

  const effectiveCoachMode: 'scroll' | 'zoom' | 'both' | null =
    coachMode ?? (coachScroll ? 'both' : null);

  useEffect(() => {
    coachArmed.current = false;
  }, [columns, effectiveCoachMode]);

  useEffect(() => {
    if (!viewport.w || !viewport.h || !contentW || !contentH) {
      return;
    }
    const prev = fittedLayout.current;
    const contentChanged =
      prev.contentW !== contentW || prev.contentH !== contentH || prev.cellSize !== cellSize;
    const viewportJumped =
      Math.abs(prev.w - viewport.w) > 2 || Math.abs(prev.h - viewport.h) > 2;
    const fit = viewportFitScale(viewport.w, viewport.h, contentW, contentH);
    // Keep digit buttons at least MIN_OPEN_CELL_PX when the board opens.
    // If the board is wider than that, open at readable scale and let the user scroll.
    const minOpenScale = Math.min(1, MIN_OPEN_CELL_PX / cellSize);
    const startScale =
      fit >= minOpenScale
        ? fit
        : fitViewport
          ? minOpenScale
          : 1;
    const armCoach = () => {
      const canCoach =
        effectiveCoachMode === 'zoom' ||
        (effectiveCoachMode !== null &&
          (contentW * startScale > viewport.w + 12 || contentH * startScale > viewport.h + 12));
      if (canCoach && !coachArmed.current) {
        coachArmed.current = true;
        setCoachPhase(effectiveCoachMode === 'zoom' ? 'zoom' : 'scroll');
        setCoachRunId((value) => value + 1);
      }
    };
    // Android can report a 1px viewport wobble after a digit tap. Re-fitting then
    // snaps the board and looks like the whole screen jumps.
    if (prev.w > 0 && !contentChanged && !viewportJumped) {
      armCoach();
      return;
    }
    if (prev.w > 0 && !contentChanged && viewportJumped) {
      const minScale = minZoomScaleForViewport(
        viewport.w,
        viewport.h,
        contentW,
        contentH,
        startScale,
      );
      minScaleSv.value = minScale;
      const placed = clampBoard(
        tx.value,
        ty.value,
        scale.value,
        contentW,
        contentH,
        viewport.w,
        viewport.h,
        pinTopLeft,
      );
      tx.value = placed.x;
      ty.value = placed.y;
      savedTx.value = placed.x;
      savedTy.value = placed.y;
      fittedLayout.current = {
        w: viewport.w,
        h: viewport.h,
        contentW,
        contentH,
        cellSize,
      };
      armCoach();
      return;
    }
    const minScale = minZoomScaleForViewport(
      viewport.w,
      viewport.h,
      contentW,
      contentH,
      startScale,
    );
    minScaleSv.value = minScale;
    if (scale.value < minScale) {
      scale.value = minScale;
      savedScale.value = minScale;
    }
    maxScaleSv.value = MAX_ZOOM_SCALE;
    scale.value = startScale;
    savedScale.value = startScale;
    const placed = clampBoard(
      BOARD_PAD - centerInset(contentW, startScale),
      BOARD_PAD - centerInset(contentH, startScale),
      startScale,
      contentW,
      contentH,
      viewport.w,
      viewport.h,
      pinTopLeft,
    );
    tx.value = placed.x;
    ty.value = placed.y;
    savedTx.value = placed.x;
    savedTy.value = placed.y;
    fittedLayout.current = {
      w: viewport.w,
      h: viewport.h,
      contentW,
      contentH,
      cellSize,
    };
    armCoach();
    // Re-fit only when the board itself changes. A tap must not reset pan or zoom.
  }, [
    cellSize,
    contentH,
    contentW,
    effectiveCoachMode,
    fitViewport,
    pinTopLeft,
    maxScaleSv,
    minScaleSv,
    savedScale,
    savedTx,
    savedTy,
    scale,
    tx,
    ty,
    viewport.h,
    viewport.w,
  ]);

  useEffect(() => {
    if (!coachRunId || !effectiveCoachMode || !viewport.w || !viewport.h || !contentW || !contentH) {
      return;
    }
    clearCoachTimers();
    const baseScale = savedScale.value || 1;
    const baseTx = savedTx.value;
    const baseTy = savedTy.value;
    const scaledW = contentW * baseScale;
    const scaledH = contentH * baseScale;
    const timers: Array<ReturnType<typeof setTimeout>> = [];

    const runZoomDemo = (startOffset: number) => {
      const tZoomOut = setTimeout(() => {
        setCoachPhase('zoom');
        const outScale = Math.max(MIN_ZOOM_SCALE, baseScale * 0.72);
        const outPlaced = clampBoard(
          BOARD_PAD - centerInset(contentW, outScale),
          BOARD_PAD - centerInset(contentH, outScale),
          outScale,
          contentW,
          contentH,
          viewport.w,
          viewport.h,
          pinTopLeft,
        );
        scale.value = withTiming(outScale, { duration: 540 });
        tx.value = withTiming(outPlaced.x, { duration: 540 });
        ty.value = withTiming(outPlaced.y, { duration: 540 });
      }, startOffset);

      const tZoomIn = setTimeout(() => {
        const inScale = Math.min(MAX_ZOOM_SCALE, baseScale * 1.22);
        const inPlaced = clampBoard(
          BOARD_PAD - centerInset(contentW, inScale),
          BOARD_PAD - centerInset(contentH, inScale),
          inScale,
          contentW,
          contentH,
          viewport.w,
          viewport.h,
          pinTopLeft,
        );
        scale.value = withTiming(inScale, { duration: 540 });
        tx.value = withTiming(inPlaced.x, { duration: 540 });
        ty.value = withTiming(inPlaced.y, { duration: 540 });
      }, startOffset + 880);

      const tZoomBack = setTimeout(() => {
        scale.value = withTiming(baseScale, { duration: 480 });
        tx.value = withTiming(baseTx, { duration: 480 });
        ty.value = withTiming(baseTy, { duration: 480 });
      }, startOffset + 1720);

      timers.push(tZoomOut, tZoomIn, tZoomBack);
    };

    if (effectiveCoachMode === 'zoom') {
      runZoomDemo(260);
      timers.push(
        setTimeout(() => {
          setCoachPhase('none');
          onCoachScrollDone?.();
        }, 4400),
      );
    } else {
      const nudgeX = Math.min(92, Math.max(0, scaledW - viewport.w + 24));
      const nudgeY = Math.min(68, Math.max(0, scaledH - viewport.h + 24));
      // Demonstrate horizontal + vertical scroll
      tx.value = withTiming(baseTx - nudgeX * 0.55, { duration: 500 });
      if (nudgeY > 12) {
        ty.value = withTiming(baseTy - nudgeY * 0.45, { duration: 500 });
      }
      timers.push(
        setTimeout(() => {
          tx.value = withTiming(baseTx, { duration: 460 });
          ty.value = withTiming(baseTy, { duration: 460 });
        }, 620),
      );

      if (effectiveCoachMode === 'both') {
        runZoomDemo(2300);
        timers.push(
          setTimeout(() => {
            setCoachPhase('none');
            onCoachScrollDone?.();
          }, 6000),
        );
      } else {
        timers.push(
          setTimeout(() => {
            setCoachPhase('none');
            onCoachScrollDone?.();
          }, 4200),
        );
      }
    }

    coachTimers.current = timers;
    return clearCoachTimers;
  }, [
    clearCoachTimers,
    coachRunId,
    contentH,
    contentW,
    effectiveCoachMode,
    pinTopLeft,
    onCoachScrollDone,
    savedScale,
    savedTx,
    savedTy,
    scale,
    tx,
    ty,
    viewport.h,
    viewport.w,
  ]);

  const cellsRef = useRef(cells);
  cellsRef.current = cells;
  useEffect(() => {
    if (!hintToken || !viewport.w || !viewport.h || !contentW || !contentH) {
      return;
    }
    const hinted = cellsRef.current.filter((cell) => cell.hinted);
    if (hinted.length === 0) {
      return;
    }
    let minCol = columns;
    let maxCol = 0;
    let minRow = rows.length;
    let maxRow = 0;
    hideCoach();
    hinted.forEach((cell) => {
      minCol = Math.min(minCol, cell.col);
      maxCol = Math.max(maxCol, cell.col);
      minRow = Math.min(minRow, cell.row);
      maxRow = Math.max(maxRow, cell.row);
    });
    const letterOffset = showLetters ? letterRowHeight + 4 : 0;
    const framed = frameHintPair({
      minCol,
      maxCol,
      minRow,
      maxRow,
      step,
      gridPad: GRID_PAD,
      letterOffset,
      viewportW: viewport.w,
      viewportH: viewport.h,
      minScale: minScaleSv.value || MIN_ZOOM_SCALE,
      maxScale: maxScaleSv.value || MAX_ZOOM_SCALE,
      viewInset: BOARD_PAD,
    });
    const nextScale = framed.scale;
    let nextTx = translateForPoint(viewport.w / 2, framed.centerX, nextScale, contentW);
    let nextTy = translateForPoint(viewport.h / 2, framed.centerY, nextScale, contentH);
    const placed = clampBoard(
      nextTx,
      nextTy,
      nextScale,
      contentW,
      contentH,
      viewport.w,
      viewport.h,
      pinTopLeft,
    );
    nextTx = placed.x;
    nextTy = placed.y;
    const timing = { duration: 280 };
    scale.value = withTiming(nextScale, timing);
    tx.value = withTiming(nextTx, timing);
    ty.value = withTiming(nextTy, timing, (finished) => {
      if (finished) {
        savedScale.value = nextScale;
        savedTx.value = nextTx;
        savedTy.value = nextTy;
      }
    });
    resetViewportScroll(viewportNode.current);
    const frame = requestAnimationFrame(() => {
      resetViewportScroll(viewportNode.current);
    });
    const settle = setTimeout(() => {
      resetViewportScroll(viewportNode.current);
    }, 320);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(settle);
    };
  }, [
    columns,
    contentH,
    contentW,
    hideCoach,
    hintToken,
    letterRowHeight,
    maxScaleSv,
    minScaleSv,
    pinTopLeft,
    rows.length,
    savedScale,
    scale,
    showLetters,
    step,
    savedTx,
    savedTy,
    tx,
    ty,
    viewport.h,
    viewport.w,
  ]);

  const applyZoom = useCallback(
    (nextScale: number, focalX: number, focalY: number) => {
      const prev = savedScale.value || 1;
      const px = contentPoint(focalX, savedTx.value, prev, contentWSv.value);
      const py = contentPoint(focalY, savedTy.value, prev, contentHSv.value);
      const nx = translateForPoint(focalX, px, nextScale, contentWSv.value);
      const ny = translateForPoint(focalY, py, nextScale, contentHSv.value);
      const placed = clampBoard(
        nx,
        ny,
        nextScale,
        contentWSv.value,
        contentHSv.value,
        viewWSv.value,
        viewHSv.value,
        pinTopLeftSv.value === 1,
      );
      scale.value = nextScale;
      tx.value = placed.x;
      ty.value = placed.y;
      savedScale.value = nextScale;
      savedTx.value = placed.x;
      savedTy.value = placed.y;
    },
    [contentHSv, contentWSv, pinTopLeftSv, savedScale, savedTx, savedTy, scale, tx, ty, viewHSv, viewWSv],
  );

  const gesture = useMemo(() => {
    const pinch = Gesture.Pinch()
      .enabled(canPanZoom)
      .onBegin(() => {
        runOnJS(hideCoach)();
        quickZoomPending.value = false;
        quickZoomActive.value = false;
        lastTapUpAt.value = 0;
        savedScale.value = scale.value;
        savedTx.value = tx.value;
        savedTy.value = ty.value;
      })
      .onUpdate((event) => {
        const next = Math.min(
          maxScaleSv.value,
          Math.max(minScaleSv.value, savedScale.value * event.scale),
        );
        const prev = savedScale.value || 1;
        const px = contentPoint(event.focalX, savedTx.value, prev, contentWSv.value);
        const py = contentPoint(event.focalY, savedTy.value, prev, contentHSv.value);
        const nx = translateForPoint(event.focalX, px, next, contentWSv.value);
        const ny = translateForPoint(event.focalY, py, next, contentHSv.value);
        const placed = clampBoard(
          nx,
          ny,
          next,
          contentWSv.value,
          contentHSv.value,
          viewWSv.value,
          viewHSv.value,
          pinTopLeftSv.value === 1,
        );
        scale.value = next;
        tx.value = placed.x;
        ty.value = placed.y;
      })
      .onEnd(() => {
        const placed = clampBoard(
          tx.value,
          ty.value,
          scale.value,
          contentWSv.value,
          contentHSv.value,
          viewWSv.value,
          viewHSv.value,
          pinTopLeftSv.value === 1,
        );
        tx.value = placed.x;
        ty.value = placed.y;
        savedScale.value = scale.value;
        savedTx.value = placed.x;
        savedTy.value = placed.y;
      });
    const quickZoomPan = Gesture.Pan()
      .enabled(canPanZoom)
      .maxPointers(1)
      .manualActivation(true)
      .onTouchesDown((event, stateManager) => {
        const touch = event.allTouches[0];
        if (!touch || event.numberOfTouches !== 1) {
          quickZoomPending.value = false;
          stateManager.fail();
          return;
        }
        if (
          !isQuickZoomSecondTap(
            Date.now(),
            touch.absoluteX,
            touch.absoluteY,
            lastTapUpAt.value,
            lastTapUpX.value,
            lastTapUpY.value,
          )
        ) {
          quickZoomPending.value = false;
          stateManager.fail();
          return;
        }
        // Second tap is down: hold zoom until a short drag, so a plain re-tap still picks the digit.
        quickZoomPending.value = true;
        quickZoomActive.value = false;
        lastTapUpAt.value = 0;
        quickZoomStartScale.value = scale.value || 1;
        quickZoomStartTx.value = tx.value;
        quickZoomStartTy.value = ty.value;
        quickZoomFocalX.value = touch.x;
        quickZoomFocalY.value = touch.y;
      })
      .onTouchesMove((event, stateManager) => {
        if (!quickZoomPending.value || quickZoomActive.value) {
          return;
        }
        const touch = event.allTouches[0];
        if (!touch) {
          return;
        }
        const dist = Math.hypot(
          touch.x - quickZoomFocalX.value,
          touch.y - quickZoomFocalY.value,
        );
        if (dist >= QUICK_ZOOM_ACTIVATE_DIST) {
          stateManager.activate();
        }
      })
      .onTouchesUp((event, stateManager) => {
        if (quickZoomActive.value) {
          return;
        }
        if (quickZoomPending.value && event.numberOfTouches === 0) {
          quickZoomPending.value = false;
          stateManager.fail();
        }
      })
      .onStart(() => {
        quickZoomActive.value = true;
        runOnJS(lockCellPress)();
        runOnJS(hideCoach)();
      })
      .onUpdate((event) => {
        if (!quickZoomActive.value) {
          return;
        }
        const startS = quickZoomStartScale.value || 1;
        const next = Math.min(
          maxScaleSv.value,
          Math.max(
            minScaleSv.value,
            startS * Math.exp(event.translationY * QUICK_ZOOM_EXP_SENSITIVITY),
          ),
        );
        const fx = quickZoomFocalX.value;
        const fy = quickZoomFocalY.value;
        const px = contentPoint(fx, quickZoomStartTx.value, startS, contentWSv.value);
        const py = contentPoint(fy, quickZoomStartTy.value, startS, contentHSv.value);
        const nx = translateForPoint(fx, px, next, contentWSv.value);
        const ny = translateForPoint(fy, py, next, contentHSv.value);
        const placed = clampBoard(
          nx,
          ny,
          next,
          contentWSv.value,
          contentHSv.value,
          viewWSv.value,
          viewHSv.value,
          pinTopLeftSv.value === 1,
        );
        scale.value = next;
        tx.value = placed.x;
        ty.value = placed.y;
      })
      .onFinalize(() => {
        const wasActive = quickZoomActive.value;
        quickZoomPending.value = false;
        quickZoomActive.value = false;
        if (!wasActive) {
          return;
        }
        const placed = clampBoard(
          tx.value,
          ty.value,
          scale.value,
          contentWSv.value,
          contentHSv.value,
          viewWSv.value,
          viewHSv.value,
          pinTopLeftSv.value === 1,
        );
        tx.value = placed.x;
        ty.value = placed.y;
        savedScale.value = scale.value;
        savedTx.value = placed.x;
        savedTy.value = placed.y;
        runOnJS(unlockCellPressSoon)();
      });
    const pan = Gesture.Pan()
      .enabled(canPanZoom)
      // Scroll starts only after a clear drag, so a tap with a little finger slip still picks the digit.
      .activeOffsetX([-14, 14])
      .activeOffsetY([-14, 14])
      .maxPointers(1)
      .onTouchesDown((event) => {
        const touch = event.allTouches[0];
        if (!touch || event.numberOfTouches !== 1) {
          tapMoved.value = true;
          return;
        }
        tapDownAt.value = Date.now();
        tapDownX.value = touch.x;
        tapDownY.value = touch.y;
        tapMoved.value = false;
      })
      .onTouchesMove((event) => {
        const touch = event.allTouches[0];
        if (!touch || tapMoved.value) {
          return;
        }
        if (Math.hypot(touch.x - tapDownX.value, touch.y - tapDownY.value) > 12) {
          tapMoved.value = true;
        }
      })
      .onTouchesUp((event) => {
        if (quickZoomActive.value || tapMoved.value) {
          return;
        }
        if (event.numberOfTouches > 0) {
          return;
        }
        const touch = event.changedTouches[0];
        if (!touch) {
          return;
        }
        const now = Date.now();
        if (now - tapDownAt.value > QUICK_ZOOM_TAP_MAX_MS) {
          return;
        }
        lastTapUpAt.value = now;
        lastTapUpX.value = touch.absoluteX;
        lastTapUpY.value = touch.absoluteY;
      })
      .onBegin(() => {
        savedTx.value = tx.value;
        savedTy.value = ty.value;
      })
      .onStart(() => {
        if (quickZoomPending.value || quickZoomActive.value) {
          return;
        }
        lastTapUpAt.value = 0;
        runOnJS(hideCoach)();
      })
      .onUpdate((event) => {
        if (event.numberOfPointers > 1 || quickZoomPending.value || quickZoomActive.value) {
          return;
        }
        const sw = contentWSv.value * scale.value;
        const sh = contentHSv.value * scale.value;
        const vw = viewWSv.value;
        const vh = viewHSv.value;
        const dragX = axisOverflow(vw, sw) > 0 ? event.translationX : 0;
        const dragY = axisOverflow(vh, sh) > 0 ? event.translationY : 0;
        const placed = clampBoard(
          savedTx.value + dragX,
          savedTy.value + dragY,
          scale.value,
          contentWSv.value,
          contentHSv.value,
          vw,
          vh,
          pinTopLeftSv.value === 1,
        );
        tx.value = placed.x;
        ty.value = placed.y;
      })
      .onEnd(() => {
        const placed = clampBoard(
          tx.value,
          ty.value,
          scale.value,
          contentWSv.value,
          contentHSv.value,
          viewWSv.value,
          viewHSv.value,
          pinTopLeftSv.value === 1,
        );
        tx.value = placed.x;
        ty.value = placed.y;
        savedTx.value = placed.x;
        savedTy.value = placed.y;
      });
    // Simultaneous so the scroll pan still sees tap-up events and can arm the next quick zoom.
    return Gesture.Simultaneous(pinch, quickZoomPan, pan);
  }, [
    canPanZoom,
    contentHSv,
    contentWSv,
    hideCoach,
    lastTapUpAt,
    lastTapUpX,
    lastTapUpY,
    lockCellPress,
    maxScaleSv,
    minScaleSv,
    pinTopLeftSv,
    quickZoomActive,
    quickZoomFocalX,
    quickZoomFocalY,
    quickZoomPending,
    quickZoomStartScale,
    quickZoomStartTx,
    quickZoomStartTy,
    savedScale,
    savedTx,
    savedTy,
    scale,
    tapDownAt,
    tapDownX,
    tapDownY,
    tapMoved,
    tx,
    ty,
    unlockCellPressSoon,
    viewHSv,
    viewWSv,
  ]);

  const boardStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: scale.value }],
  }));

  const hBarTrackStyle = useAnimatedStyle(() => {
    const sw = contentWSv.value * scale.value;
    const show = viewWSv.value > 0 && axisOverflow(viewWSv.value, sw) > 0;
    return { opacity: show ? 1 : 0 };
  });

  const hBarThumbStyle = useAnimatedStyle(() => {
    const vw = viewWSv.value;
    const sw = contentWSv.value * scale.value;
    if (vw <= 0 || axisOverflow(vw, sw) <= 0) {
      return { width: 0, transform: [{ translateX: 0 }] };
    }
    const trackW = Math.max(40, vw - SCROLL_TRACK_INSET * 2);
    const visualX = tx.value + centerInset(contentWSv.value, scale.value);
    const maxScroll = Math.max(1, sw - vw + BOARD_PAD * 2);
    const p = Math.min(1, Math.max(0, (BOARD_PAD - visualX) / maxScroll));
    const thumbW = Math.max(36, Math.min(trackW - 8, (vw / sw) * trackW));
    return {
      width: thumbW,
      transform: [{ translateX: p * (trackW - thumbW) }],
    };
  });

  const vBarTrackStyle = useAnimatedStyle(() => {
    const sh = contentHSv.value * scale.value;
    const show = viewHSv.value > 0 && axisOverflow(viewHSv.value, sh) > 0;
    return { opacity: show ? 1 : 0 };
  });

  const vBarThumbStyle = useAnimatedStyle(() => {
    const vh = viewHSv.value;
    const sh = contentHSv.value * scale.value;
    if (vh <= 0 || axisOverflow(vh, sh) <= 0) {
      return { height: 0, transform: [{ translateY: 0 }] };
    }
    const trackH = Math.max(40, vh - SCROLL_TRACK_INSET * 2 - 10);
    const visualY = ty.value + centerInset(contentHSv.value, scale.value);
    const maxScroll = Math.max(1, sh - vh + BOARD_PAD * 2);
    const p = Math.min(1, Math.max(0, (BOARD_PAD - visualY) / maxScroll));
    const thumbH = Math.max(36, Math.min(trackH - 8, (vh / sh) * trackH));
    return {
      height: thumbH,
      transform: [{ translateY: p * (trackH - thumbH) }],
    };
  });

  const rightFadeStyle = useAnimatedStyle(() => {
    const vw = viewWSv.value;
    const sw = contentWSv.value * scale.value;
    if (vw <= 0 || axisOverflow(vw, sw) <= 0) {
      return { opacity: 0 };
    }
    const visualX = tx.value + centerInset(contentWSv.value, scale.value);
    const moreRight = visualX + sw > vw + 8;
    return { opacity: moreRight ? 1 : 0 };
  });

  const wheelCleanup = useRef<(() => void) | null>(null);
  const bindWheel = useCallback(
    (node: unknown) => {
      wheelCleanup.current?.();
      wheelCleanup.current = null;
      viewportNode.current = (node as WheelNode) || null;
      resetViewportScroll(node);
      if (Platform.OS !== 'web' || !node) {
        return;
      }
      const target = node as WheelNode;
      if (typeof target.addEventListener !== 'function') {
        return;
      }
      const onWheel = (event: { preventDefault: () => void; deltaY: number }) => {
        event.preventDefault();
        hideCoach();
        const factor = event.deltaY < 0 ? 1.08 : 0.92;
        const next = Math.min(maxScaleSv.value, Math.max(minScaleSv.value, savedScale.value * factor));
        applyZoom(next, viewWSv.value / 2, viewHSv.value / 2);
      };
      const onScroll = () => {
        resetViewportScroll(target);
      };
      target.addEventListener('wheel', onWheel, { passive: false });
      target.addEventListener('scroll', onScroll);
      wheelCleanup.current = () => {
        target.removeEventListener('wheel', onWheel);
        target.removeEventListener('scroll', onScroll);
      };
    },
    [applyZoom, hideCoach, maxScaleSv, minScaleSv, savedScale, viewHSv, viewWSv],
  );

  useEffect(() => () => wheelCleanup.current?.(), []);

  const grid = (
    <View
      style={[layout.grid, styles.gridPad]}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        setContent((prev) => (prev.w === width && prev.h === height ? prev : { w: width, h: height }));
      }}
    >
      {showLetters ? (
        <View style={styles.letterRow}>
          {columnLetters!.slice(0, columns).map((letter, index) => (
            <View key={`letter-${index}`} style={[styles.letterCell, layout.letterCell]}>
              {lettersHidden ? (
                <IconStar size={Math.max(14, Math.round(cellSize * 0.42))} color={colors.primaryDark} />
              ) : (
                <Text style={[styles.letterText, layout.letterText]}>{letter}</Text>
              )}
            </View>
          ))}
          {onToggleLettersHidden ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                lettersHidden ? t('privacy.showPartnerName') : t('privacy.hidePartnerName')
              }
              onPress={onToggleLettersHidden}
              hitSlop={8}
              style={(state: HoverPress) => [
                styles.hideBtn,
                layout.letterCell,
                isHovered(state) && styles.hideBtnHover,
              ]}
            >
              <IconEye
                size={Math.max(16, Math.round(cellSize * 0.42))}
                color={colors.primaryDark}
                off={lettersHidden}
              />
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {rows.map((row, rowIndex) => (
        <View key={`row-${rowIndex}`} style={styles.row} pointerEvents={interactive ? 'auto' : 'none'}>
          {row.map((cell) => (
            <DigitCell
              key={cell.id}
              id={cell.id}
              value={cell.value}
              selected={cell.selected}
              crossed={cell.crossed}
              hinted={cell.hinted}
              tutorial={highlightSet.has(cell.id)}
              size={cellSize}
              onPress={pressCell}
            />
          ))}
        </View>
      ))}
    </View>
  );

  const fitted = contentH > 0 && viewport.h > 0;

  const onBoardTouchStartCapture = useCallback(
    (event: GestureResponderEvent) => {
      if (!canPanZoom) {
        return;
      }
      tapBackupRef.current = {
        at: Date.now(),
        x: event.nativeEvent.pageX,
        y: event.nativeEvent.pageY,
        moved: false,
      };
    },
    [canPanZoom],
  );
  const onBoardTouchMoveCapture = useCallback((event: GestureResponderEvent) => {
    const tap = tapBackupRef.current;
    if (tap.moved) {
      return;
    }
    if (Math.hypot(event.nativeEvent.pageX - tap.x, event.nativeEvent.pageY - tap.y) > 12) {
      tap.moved = true;
    }
  }, []);
  const onBoardTouchEndCapture = useCallback(
    (event: GestureResponderEvent) => {
      if (!canPanZoom || tapBackupRef.current.moved || blockCellPressRef.current) {
        return;
      }
      const now = Date.now();
      if (now - tapBackupRef.current.at > QUICK_ZOOM_TAP_MAX_MS) {
        return;
      }
      lastTapUpAt.value = now;
      lastTapUpX.value = event.nativeEvent.pageX;
      lastTapUpY.value = event.nativeEvent.pageY;
    },
    [canPanZoom, lastTapUpAt, lastTapUpX, lastTapUpY],
  );

  return (
    <View
      ref={bindWheel}
      style={[styles.viewport, !interactive && !canPanZoom && styles.dimmed]}
      collapsable={false}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        resetViewportScroll(viewportNode.current);
        setViewport((prev) => (prev.w === width && prev.h === height ? prev : { w: width, h: height }));
      }}
    >
      <GestureDetector gesture={gesture}>
        <Animated.View
          style={styles.gestureFill}
          onTouchStartCapture={onBoardTouchStartCapture}
          onTouchMoveCapture={onBoardTouchMoveCapture}
          onTouchEndCapture={onBoardTouchEndCapture}
        >
          <Animated.View
            style={[
              styles.boardOrigin,
              { width: contentW, height: contentH },
              boardStyle,
            ]}
          >
            {grid}
          </Animated.View>
        </Animated.View>
      </GestureDetector>
      {fitted ? (
        <>
          <Animated.View pointerEvents="none" style={[styles.rightFade, rightFadeStyle]}>
            <LinearGradient
              colors={['rgba(248, 240, 248, 0)', 'rgba(248, 240, 248, 0.92)']}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
          <Animated.View pointerEvents="none" style={[styles.hBarTrack, hBarTrackStyle]}>
            <Animated.View style={[styles.hBarThumb, hBarThumbStyle]} />
          </Animated.View>
          <Animated.View pointerEvents="none" style={[styles.vBarTrack, vBarTrackStyle]}>
            <Animated.View style={[styles.vBarThumb, vBarThumbStyle]} />
          </Animated.View>
        </>
      ) : null}
      {coachPhase !== 'none' ? (
        <View pointerEvents="none" style={styles.coach}>
          <View style={styles.coachCard}>
            {coachPhase === 'zoom' ? <PinchHint /> : <ScrollHint />}
            <Text style={styles.coachText}>
              {coachPhase === 'zoom' ? t('game.zoomHint') : t('game.scrollHint')}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  viewport: {
    flex: 1,
    width: '100%',
    alignSelf: 'stretch',
    minWidth: 0,
    minHeight: 0,
    overflow: 'hidden',
  },
  dimmed: { opacity: 0.55 },
  gestureFill: {
    flex: 1,
  },
  boardOrigin: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  hidden: {
    opacity: 0,
  },
  gridPad: {
    padding: GRID_PAD,
    paddingBottom: 16,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    flexShrink: 0,
  },
  letterRow: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    flexShrink: 0,
    alignItems: 'center',
    marginBottom: 4,
  },
  letterCell: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.sm,
    backgroundColor: colors.primarySoft,
  },
  letterText: {
    fontWeight: '800',
    color: colors.primaryDark,
    textTransform: 'uppercase',
  },
  hideBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  hideBtnHover: {
    backgroundColor: colors.surfaceSoft,
  },
  coach: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 22,
    paddingHorizontal: spacing.sm,
  },
  rightFade: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 12,
    width: 26,
  },
  hBarTrack: {
    position: 'absolute',
    left: SCROLL_TRACK_INSET,
    right: SCROLL_TRACK_INSET,
    bottom: 3,
    height: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(194, 74, 124, 0.14)',
    overflow: 'hidden',
  },
  hBarThumb: {
    height: 5,
    borderRadius: 999,
    backgroundColor: colors.primary,
  },
  vBarTrack: {
    position: 'absolute',
    top: SCROLL_TRACK_INSET,
    bottom: SCROLL_TRACK_INSET + 10,
    right: 3,
    width: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(194, 74, 124, 0.14)',
    overflow: 'hidden',
  },
  vBarThumb: {
    width: 5,
    borderRadius: 999,
    backgroundColor: colors.primary,
  },
  coachCard: {
    backgroundColor: 'rgba(255, 248, 251, 0.94)',
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.primarySoft,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    gap: 8,
    maxWidth: 280,
    width: '100%',
    alignSelf: 'center',
  },
  coachText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primaryDark,
    textAlign: 'center',
    maxWidth: '100%',
  },
  scrollRow: {
    width: 88,
    height: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  scrollArrow: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.primary,
  },
  pinchDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinchArrow: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.primaryDark,
  },
});
