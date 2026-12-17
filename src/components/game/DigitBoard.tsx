import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated as RNAnimated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector, Pressable } from 'react-native-gesture-handler';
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

const GRID_PAD = 8;

type WheelNode = {
  addEventListener: (
    type: 'wheel',
    listener: (event: { preventDefault: () => void; deltaY: number }) => void,
    options?: { passive?: boolean },
  ) => void;
  removeEventListener: (
    type: 'wheel',
    listener: (event: { preventDefault: () => void; deltaY: number }) => void,
  ) => void;
};

type Props = {
  cells: DigitCellModel[];
  columns: number;
  highlightIds?: string[];
  compact?: boolean;
  interactive?: boolean;
  /** One letter per column when the board width follows the name. */
  columnLetters?: string[];
  lettersHidden?: boolean;
  onToggleLettersHidden?: () => void;
  /** Bumps when a hint should move the board onto the highlighted pair. */
  hintToken?: number;
  /** First visit: start zoomed out and show a pinch-in cue. */
  coachZoom?: boolean;
  onPress: (id: string) => void;
};

function PinchHint() {
  const spread = useRef(new RNAnimated.Value(0)).current;
  useEffect(() => {
    const loop = RNAnimated.loop(
      RNAnimated.sequence([
        RNAnimated.timing(spread, {
          toValue: 1,
          duration: 700,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        RNAnimated.timing(spread, {
          toValue: 0,
          duration: 520,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [spread]);
  const leftX = spread.interpolate({ inputRange: [0, 1], outputRange: [10, -16] });
  const rightX = spread.interpolate({ inputRange: [0, 1], outputRange: [-10, 16] });
  return (
    <View style={styles.pinchRow}>
      <RNAnimated.View style={[styles.pinchDot, { transform: [{ translateX: leftX }] }]} />
      <RNAnimated.View style={[styles.pinchDot, { transform: [{ translateX: rightX }] }]} />
    </View>
  );
}

export function DigitBoard({
  cells,
  columns,
  highlightIds = [],
  compact = false,
  interactive = true,
  columnLetters,
  lettersHidden = false,
  onToggleLettersHidden,
  hintToken = 0,
  coachZoom = false,
  onPress,
}: Props) {
  const { t } = useTranslation();
  const highlightSet = new Set(highlightIds);
  const rows = chunkRows(cells, columns);
  const [viewport, setViewport] = useState({ w: 0, h: 0 });
  const [content, setContent] = useState({ w: 0, h: 0 });
  const [coachOn, setCoachOn] = useState(false);
  const coachArmed = useRef(false);
  const cellSize = compact ? 36 : viewport.w > 0 && viewport.w < 380 ? 40 : 44;
  const cellMargin = Math.max(2, Math.round(cellSize * 0.06));
  const step = cellSize + cellMargin * 2;
  const showLetters = Boolean(columnLetters && columnLetters.length > 0);
  const letterRowHeight = showLetters ? Math.max(28, Math.round(cellSize * 0.72)) + cellMargin * 2 + 4 : 0;
  const boardWidth =
    columns * step +
    (onToggleLettersHidden ? step : 0) +
    GRID_PAD * 2;
  const layout = useMemo(
    () =>
      StyleSheet.create({
        grid: {
          width: boardWidth,
          flexShrink: 0,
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
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const savedTx = useSharedValue(0);
  const savedTy = useSharedValue(0);
  const minScaleSv = useSharedValue(1);
  const maxScaleSv = useSharedValue(1.8);

  const hideCoach = useCallback(() => setCoachOn(false), []);

  const contentW = content.w || boardWidth;
  const contentH = content.h;

  useEffect(() => {
    if (!viewport.w || !viewport.h || !contentW || !contentH) {
      return;
    }
    const fit = Math.min(viewport.w / contentW, viewport.h / contentH, 1);
    const safe = Math.max(0.18, fit * 0.96);
    minScaleSv.value = safe;
    maxScaleSv.value = Math.max(1.6, safe);
    scale.value = safe;
    savedScale.value = safe;
    const nextTx = (viewport.w - contentW) / 2;
    const nextTy = (viewport.h - contentH) / 2;
    tx.value = nextTx;
    ty.value = nextTy;
    savedTx.value = nextTx;
    savedTy.value = nextTy;
    if (coachZoom && !coachArmed.current) {
      coachArmed.current = true;
      setCoachOn(true);
    }
  }, [
    coachZoom,
    contentH,
    contentW,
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
    if (!coachOn) {
      return;
    }
    const id = setTimeout(() => setCoachOn(false), 5200);
    return () => clearTimeout(id);
  }, [coachOn]);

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
    hinted.forEach((cell) => {
      const index = cellsRef.current.findIndex((item) => item.id === cell.id);
      if (index < 0) {
        return;
      }
      const col = index % columns;
      const row = Math.floor(index / columns);
      minCol = Math.min(minCol, col);
      maxCol = Math.max(maxCol, col);
      minRow = Math.min(minRow, row);
      maxRow = Math.max(maxRow, row);
    });
    const letterOffset = showLetters ? letterRowHeight + 4 : 0;
    const px = GRID_PAD + ((minCol + maxCol) / 2) * step + step / 2;
    const py = GRID_PAD + letterOffset + ((minRow + maxRow) / 2) * step + step / 2;
    const min = minScaleSv.value;
    const max = maxScaleSv.value;
    const readable = Math.min(max, Math.max(min, 40 / cellSize));
    const nextScale = Math.min(max, Math.max(scale.value, readable));
    const nextTx = viewport.w / 2 - contentW / 2 - (px - contentW / 2) * nextScale;
    const nextTy = viewport.h / 2 - contentH / 2 - (py - contentH / 2) * nextScale;
    const timing = { duration: 240 };
    tx.value = withTiming(nextTx, timing);
    ty.value = withTiming(nextTy, timing);
    scale.value = withTiming(nextScale, timing, (finished) => {
      if (finished) {
        savedScale.value = nextScale;
        savedTx.value = nextTx;
        savedTy.value = nextTy;
      }
    });
  }, [
    cellSize,
    columns,
    contentH,
    contentW,
    hintToken,
    letterRowHeight,
    maxScaleSv,
    minScaleSv,
    rows.length,
    savedScale,
    savedTx,
    savedTy,
    scale,
    showLetters,
    step,
    tx,
    ty,
    viewport.h,
    viewport.w,
  ]);

  const gesture = useMemo(() => {
    const pinch = Gesture.Pinch()
      .onBegin(() => {
        runOnJS(hideCoach)();
      })
      .onUpdate((event) => {
        const next = Math.min(
          maxScaleSv.value,
          Math.max(minScaleSv.value, savedScale.value * event.scale),
        );
        scale.value = next;
      })
      .onEnd(() => {
        savedScale.value = scale.value;
      });
    const pan = Gesture.Pan()
      .activeOffsetX([-14, 14])
      .activeOffsetY([-14, 14])
      .onBegin(() => {
        runOnJS(hideCoach)();
      })
      .onUpdate((event) => {
        tx.value = savedTx.value + event.translationX;
        ty.value = savedTy.value + event.translationY;
      })
      .onEnd(() => {
        savedTx.value = tx.value;
        savedTy.value = ty.value;
      });
    return Gesture.Simultaneous(pinch, pan, Gesture.Native());
  }, [hideCoach, maxScaleSv, minScaleSv, savedScale, savedTx, savedTy, scale, tx, ty]);

  const translateStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }],
  }));
  const scaleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const wheelCleanup = useRef<(() => void) | null>(null);
  const bindWheel = useCallback(
    (node: unknown) => {
      wheelCleanup.current?.();
      wheelCleanup.current = null;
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
        scale.value = next;
        savedScale.value = next;
      };
      target.addEventListener('wheel', onWheel, { passive: false });
      wheelCleanup.current = () => target.removeEventListener('wheel', onWheel);
    },
    [hideCoach, maxScaleSv, minScaleSv, savedScale, scale],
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
                <IconStar size={Math.max(14, Math.round(cellSize * 0.42))} color={colors.gold} />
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
              value={cell.value}
              selected={cell.selected}
              crossed={cell.crossed}
              hinted={cell.hinted}
              tutorial={highlightSet.has(cell.id)}
              size={cellSize}
              onPress={() => onPress(cell.id)}
            />
          ))}
        </View>
      ))}
    </View>
  );

  const fitted = content.h > 0 && viewport.h > 0;

  return (
    <View
      ref={bindWheel}
      style={[styles.viewport, !interactive && styles.dimmed]}
      collapsable={false}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        setViewport((prev) => (prev.w === width && prev.h === height ? prev : { w: width, h: height }));
      }}
    >
      <GestureDetector gesture={gesture}>
        <Animated.View style={styles.gestureFill}>
          <Animated.View
            style={[
              styles.boardOrigin,
              { width: contentW },
              contentH > 0 ? { height: contentH } : null,
              translateStyle,
              !fitted && styles.hidden,
            ]}
          >
            <Animated.View style={scaleStyle}>{grid}</Animated.View>
          </Animated.View>
        </Animated.View>
      </GestureDetector>
      {coachOn ? (
        <View pointerEvents="none" style={styles.coach}>
          <View style={styles.coachCard}>
            <PinchHint />
            <Text style={styles.coachText}>{t('game.zoomHint')}</Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  viewport: {
    flex: 1,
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
    justifyContent: 'center',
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
    maxWidth: 260,
  },
  coachText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primaryDark,
    textAlign: 'center',
  },
  pinchRow: {
    width: 72,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinchDot: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.surface,
  },
});
