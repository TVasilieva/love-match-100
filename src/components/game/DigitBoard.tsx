import React, { useMemo } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { chunkRows } from '../../engine/digits';
import { DigitCell as DigitCellModel } from '../../engine/matching';
import { colors, radii } from '../../theme';
import { HoverPress, isHovered } from '../../theme/press';
import { IconEye, IconStar } from '../ui/Icons';
import { DigitCell } from './DigitCell';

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
  const showLetters = Boolean(columnLetters && columnLetters.length > 0);
  // Explicit width so wide boards (50+ cols) overflow and scroll instead of shrinking.
  const boardWidth =
    columns * (cellSize + cellMargin * 2) + (onToggleLettersHidden ? cellSize + cellMargin * 2 : 0);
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
    <View style={[styles.viewport, !interactive && styles.dimmed]}>
      {Platform.OS === 'web' ? (
        // One overflow box scrolls both axes on Safari / Chrome (nested RN ScrollViews fight).
        <View style={styles.webScroll}>{grid}</View>
      ) : (
        <ScrollView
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
    padding: 8,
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
