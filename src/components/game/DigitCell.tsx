import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { Platform, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import { Pressable } from 'react-native-gesture-handler';
import { useMusicActions } from '../../context/MusicContext';
import { colors, radii } from '../../theme';
import { HoverPress, isHovered } from '../../theme/press';
import { matchFxEnabled } from '../../engine/matchFx';
import { useSpawnMatchBubbles } from './MatchBubbles';

/** Both cells of a pair flip in one commit — play the chime once. */
let lastMatchChimeAt = 0;

const boxStyleCache = new Map<number, ViewStyle>();
function getBoxStyle(size: number): ViewStyle {
  let cached = boxStyleCache.get(size);
  if (!cached) {
    cached = {
      width: size,
      height: size,
      margin: Math.max(2, Math.round(size * 0.06)),
      flexShrink: 0,
    };
    boxStyleCache.set(size, cached);
  }
  return cached;
}

const textStyleCache = new Map<string, TextStyle>();
function getTextStyle(fontSize: number, textColor: string, showCrossed: boolean): TextStyle {
  const key = `${fontSize}|${textColor}|${showCrossed ? 1 : 0}`;
  let cached = textStyleCache.get(key);
  if (!cached) {
    cached = {
      fontWeight: '700',
      fontSize,
      color: textColor,
      ...(showCrossed
        ? { textDecorationLine: 'line-through' as const, textDecorationColor: textColor }
        : null),
      ...(Platform.OS === 'web' ? ({ WebkitTextFillColor: textColor } as TextStyle) : null),
    };
    textStyleCache.set(key, cached);
  }
  return cached;
}

export type DigitCellForceState =
  | 'default'
  | 'hover'
  | 'pressed'
  | 'selected'
  | 'hinted'
  | 'crossed'
  | 'disabled';

type Props = {
  id?: string;
  value: number;
  selected: boolean;
  crossed: boolean;
  hinted: boolean;
  tutorial?: boolean;
  size?: number;
  /** Gallery / docs: freeze a visual state. */
  forceState?: DigitCellForceState;
  onPress: (id?: string) => void;
};

export const DigitCell = React.memo(function DigitCell({
  id,
  value,
  selected,
  crossed,
  hinted,
  tutorial,
  size = 44,
  forceState,
  onPress,
}: Props) {
  const { playKeyClick, playMatchChime } = useMusicActions();
  const playMatchChimeRef = useRef(playMatchChime);
  playMatchChimeRef.current = playMatchChime;
  const spawnBubbles = useSpawnMatchBubbles();
  const spawnBubblesRef = useRef(spawnBubbles);
  spawnBubblesRef.current = spawnBubbles;
  const cellRef = useRef<{
    measureInWindow?: (callback: (x: number, y: number, width: number, height: number) => void) => void;
    getBoundingClientRect?: () => { x: number; y: number; width: number; height: number };
  } | null>(null);
  const fontSize = size >= 42 ? 18 : size >= 36 ? 15 : 13;
  const boxStyle = getBoxStyle(size);
  const frozen = Boolean(forceState);
  const showSelected = forceState ? forceState === 'selected' : selected;
  const showCrossed = forceState ? forceState === 'crossed' : crossed;
  const showHinted = forceState
    ? forceState === 'hinted'
    : Boolean((tutorial || hinted) && !selected);
  const showDisabled = forceState === 'disabled';
  const showClick = showSelected;
  const textColor = showCrossed || showDisabled
    ? colors.textMuted
    : showClick
      ? colors.textOnPrimary
      : colors.text;
  // One cached object so iOS applies fontWeight and color together without allocating per cell.
  const textStyle = getTextStyle(fontSize, textColor, showCrossed);
  const crossedBefore = useRef(showCrossed);
  useLayoutEffect(() => {
    const becameCrossed = showCrossed && !crossedBefore.current;
    crossedBefore.current = showCrossed;
    if (!becameCrossed || forceState || !matchFxEnabled()) {
      return;
    }
    const now = Date.now();
    if (now - lastMatchChimeAt > 40) {
      lastMatchChimeAt = now;
      playMatchChimeRef.current();
    }
    const node = cellRef.current;
    const emit = (x: number, y: number, width: number, height: number) => {
      if (width < 1 || height < 1) {
        return;
      }
      spawnBubblesRef.current(x + width / 2, y + height / 2);
    };
    const rect = node?.getBoundingClientRect?.();
    if (rect) {
      emit(rect.x, rect.y, rect.width, rect.height);
      return;
    }
    node?.measureInWindow?.(emit);
  }, [forceState, showCrossed]);

  const webButtonStyle = useMemo(() => {
    if (Platform.OS !== 'web') {
      return null;
    }
    return {
      color: textColor,
      WebkitAppearance: 'none',
      WebkitTextFillColor: textColor,
    } as ViewStyle;
  }, [textColor]);

  return (
    <View
      ref={(node) => {
        cellRef.current = node as typeof cellRef.current;
      }}
      collapsable={false}
      style={boxStyle}
    >
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: showSelected, disabled: showCrossed || showDisabled }}
      // A disabled <button> on iPhone Safari paints its label black and keeps
      // that color. Block the tap without the native disabled attribute.
      disabled={Platform.OS === 'web' ? showDisabled || frozen : showCrossed || showDisabled || frozen}
      pointerEvents={showCrossed ? 'none' : 'auto'}
      tabIndex={showCrossed || showDisabled ? -1 : undefined}
      onPress={
        frozen || showCrossed || showDisabled
          ? undefined
          : () => {
              playKeyClick();
              onPress(id);
            }
      }
      style={(state: HoverPress) => {
        const hovered = forceState
          ? forceState === 'hover' || forceState === 'pressed'
          : isHovered(state) && !showCrossed && !showDisabled;
        const pressed = forceState
          ? forceState === 'pressed'
          : state.pressed && !showCrossed && !showDisabled && !frozen;
        return [
          styles.cell,
          styles.fill,
          showHinted && styles.highlight,
          showClick && styles.selected,
          showCrossed && styles.crossed,
          showDisabled && styles.disabledPreview,
          hovered && !showClick && !showCrossed && styles.hover,
          pressed && !showCrossed && styles.pressed,
          webButtonStyle,
        ];
      }}
    >
      {(state: HoverPress) => {
        const pressed = forceState
          ? forceState === 'pressed'
          : state.pressed && !showCrossed && !showDisabled && !frozen;
        const color = pressed && !showCrossed ? colors.textOnPrimary : textColor;
        return (
          <Text
            key={Platform.OS === 'web' ? color : undefined}
            style={pressed ? getTextStyle(fontSize, color, showCrossed) : textStyle}
          >
            {value}
          </Text>
        );
      }}
    </Pressable>
    </View>
  );
});

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    alignSelf: 'stretch',
  },
  cell: {
    flex: 1,
    borderRadius: radii.sm,
    backgroundColor: colors.cell,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hover: {
    transform: [{ scale: 1.06 }],
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  pressed: {
    transform: [{ scale: 0.96 }],
    borderColor: colors.primaryDark,
    backgroundColor: colors.cellSelected,
    borderWidth: 2,
  },
  selected: {
    backgroundColor: colors.cellSelected,
    borderColor: colors.primaryDark,
    borderWidth: 2,
  },
  highlight: {
    backgroundColor: colors.goldSoft,
    borderColor: colors.gold,
    borderWidth: 2,
  },
  crossed: {
    backgroundColor: colors.cellCrossed,
  },
  disabledPreview: {
    opacity: 0.4,
  },
});
