import React, { useEffect, useMemo, useRef } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { chunkRows } from '../../engine/digits';
import { DigitCell as DigitCellModel } from '../../engine/matching';
import { colors, radii } from '../../theme';
import { HoverPress, isHovered } from '../../theme/press';
import { IconEye, IconStar } from '../ui/Icons';
import { DigitCell } from './DigitCell';

const GRID_PAD = 8;

type Scrollable = {
  scrollTo: (options: { x?: number; y?: number; animated?: boolean }) => void;
};

type Measurable = {
  measureInWindow: (
    callback: (x: number, y: number, width: number, height: number) => void,
  ) => void;
};

type WebScrollNode = {
  scrollTo: (options: { left?: number; top?: number; behavior?: string }) => void;
  clientWidth?: number;
  clientHeight?: number;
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
  onPress: (id: string) => void;
};

export function DigitBoard({
  cells,
  columns,
  highlightIds = [],
  compact = false,
  interactive = true,
  columnLetters,
  lettersHidden = false,
  onToggleLettersHidden,
  onPress,
}: Props) {
  const { t } = useTranslation();
  const highlightSet = new Set(highlightIds);
  const rows = chunkRows(cells, columns);
  const { width } = useWindowDimensions();
  const cellSize = compact ? 36 : width < 380 ? 40 : 44;
  const cellMargin = Math.max(2, Math.round(cellSize * 0.06));
  const step = cellSize + cellMargin * 2;
  const showLetters = Boolean(columnLetters && columnLetters.length > 0);
  const letterRowHeight = showLetters ? Math.max(28, Math.round(cellSize * 0.72)) + cellMargin * 2 + 4 : 0;
  // Include grid padding so the last column is not clipped by the fixed width.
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

  const hScrollRef = useRef<Scrollable | null>(null);
  const vScrollRef = useRef<Scrollable | null>(null);
  const webScrollRef = useRef<WebScrollNode | null>(null);
  const viewportRef = useRef<Measurable | null>(null);
  const hintedKey = cells
    .filter((cell) => cell.hinted)
    .map((cell) => cell.id)
    .join('|');

  useEffect(() => {
    if (!hintedKey) {
      return;
    }
    const hinted = cells.filter((cell) => cell.hinted);
    if (hinted.length === 0) {
      return;
    }

    let minCol = columns;
    let maxCol = 0;
    let minRow = rows.length;
    let maxRow = 0;
    hinted.forEach((cell) => {
      const index = cells.findIndex((item) => item.id === cell.id);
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

    const targetX = GRID_PAD + ((minCol + maxCol) / 2) * step + step / 2;
    const targetY =
      GRID_PAD + letterRowHeight + ((minRow + maxRow) / 2) * step + step / 2;

    const scrollNative = (viewW: number, viewH: number) => {
      const x = Math.max(0, targetX - viewW / 2);
      const y = Math.max(0, targetY - viewH / 2);
      hScrollRef.current?.scrollTo({ x, animated: true });
      vScrollRef.current?.scrollTo({ y, animated: true });
    };

    const scrollWeb = (node: WebScrollNode, viewW: number, viewH: number) => {
      const x = Math.max(0, targetX - viewW / 2);
      const y = Math.max(0, targetY - viewH / 2);
      node.scrollTo({ left: x, top: y, behavior: 'smooth' });
    };

    requestAnimationFrame(() => {
      if (Platform.OS === 'web') {
        const node = webScrollRef.current;
        if (node && typeof node.scrollTo === 'function') {
          scrollWeb(node, node.clientWidth || width, node.clientHeight || 240);
        }
        return;
      }
      viewportRef.current?.measureInWindow((_x, _y, viewW, viewH) => {
        scrollNative(viewW || width, viewH || 240);
      });
    });
  }, [cells, columns, hintedKey, letterRowHeight, rows.length, step, width]);

  const grid = (
    <View style={[layout.grid, styles.gridPad]}>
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

  return (
    <View
      ref={(node) => {
        viewportRef.current = node as Measurable | null;
      }}
      style={[styles.viewport, !interactive && styles.dimmed]}
      collapsable={false}
    >
      {Platform.OS === 'web' ? (
        // One overflow box scrolls both axes on Safari / Chrome (nested RN ScrollViews fight).
        <View
          ref={(node) => {
            webScrollRef.current = node as unknown as WebScrollNode | null;
          }}
          style={styles.webScroll}
        >
          {grid}
        </View>
      ) : (
        <ScrollView
          ref={(node) => {
            hScrollRef.current = node as Scrollable | null;
          }}
          horizontal
          nestedScrollEnabled
          directionalLockEnabled
          bounces
          alwaysBounceHorizontal
          showsHorizontalScrollIndicator
          style={styles.scroll}
          contentContainerStyle={styles.hContent}
        >
          <ScrollView
            ref={(node) => {
              vScrollRef.current = node as Scrollable | null;
            }}
            nestedScrollEnabled
            directionalLockEnabled
            bounces
            alwaysBounceVertical
            showsVerticalScrollIndicator
            style={styles.scroll}
            contentContainerStyle={styles.vContent}
          >
            {grid}
          </ScrollView>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  viewport: {
    flex: 1,
    minWidth: 0,
    minHeight: 0,
  },
  dimmed: { opacity: 0.55 },
  webScroll: {
    flex: 1,
    minWidth: 0,
    minHeight: 0,
    overflow: 'scroll',
  },
  scroll: {
    flex: 1,
    minWidth: 0,
    minHeight: 0,
  },
  hContent: {
    flexGrow: 1,
  },
  vContent: {
    flexGrow: 1,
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
});
