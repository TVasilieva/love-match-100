import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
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

  return (
    <View style={[styles.flex, !interactive && styles.dimmed]}>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator
        nestedScrollEnabled
      >
        <ScrollView
          horizontal
          nestedScrollEnabled
          directionalLockEnabled
          showsHorizontalScrollIndicator
          contentContainerStyle={styles.board}
        >
          <View>
            {showLetters ? (
              <View style={styles.letterRow}>
                {columnLetters!.slice(0, columns).map((letter, index) => (
                  <View
                    key={`letter-${index}`}
                    style={[
                      styles.letterCell,
                      {
                        width: cellSize,
                        height: Math.max(28, Math.round(cellSize * 0.72)),
                        margin: cellMargin,
                      },
                    ]}
                  >
                    {lettersHidden ? (
                      <IconStar size={Math.max(14, Math.round(cellSize * 0.42))} color={colors.gold} />
                    ) : (
                      <Text style={[styles.letterText, { fontSize: Math.max(13, Math.round(cellSize * 0.38)) }]}>
                        {letter}
                      </Text>
                    )}
                  </View>
                ))}
                {onToggleLettersHidden ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={
                      lettersHidden ? t('game.showNameLetters') : t('game.hideNameLetters')
                    }
                    onPress={onToggleLettersHidden}
                    hitSlop={8}
                    style={(state: HoverPress) => [
                      styles.hideBtn,
                      {
                        width: cellSize,
                        height: Math.max(28, Math.round(cellSize * 0.72)),
                        margin: cellMargin,
                      },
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
        </ScrollView>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  dimmed: { opacity: 0.55 },
  content: { flexGrow: 1 },
  board: { padding: 8, paddingBottom: 16 },
  row: { flexDirection: 'row' },
  letterRow: {
    flexDirection: 'row',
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
