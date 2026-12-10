import React, { useMemo } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextStyle, ViewStyle } from 'react-native';
import { useMusic } from '../../context/MusicContext';
import { colors, radii } from '../../theme';
import { HoverPress, isHovered } from '../../theme/press';

export type DigitCellForceState =
  | 'default'
  | 'hover'
  | 'pressed'
  | 'selected'
  | 'hinted'
  | 'crossed'
  | 'disabled';

type Props = {
  value: number;
  selected: boolean;
  crossed: boolean;
  hinted: boolean;
  tutorial?: boolean;
  size?: number;
  /** Gallery / docs: freeze a visual state. */
  forceState?: DigitCellForceState;
  onPress: () => void;
};

export function DigitCell({
  value,
  selected,
  crossed,
  hinted,
  tutorial,
  size = 44,
  forceState,
  onPress,
}: Props) {
  const { playKeyClick } = useMusic();
  const fontSize = size >= 42 ? 18 : size >= 36 ? 15 : 13;
  const layout = useMemo(
    () =>
      StyleSheet.create({
        box: {
          width: size,
          height: size,
          margin: Math.max(2, Math.round(size * 0.06)),
          flexShrink: 0,
        },
      }),
    [size],
  );
  const frozen = Boolean(forceState);
  const showSelected = forceState ? forceState === 'selected' : selected;
  const showCrossed = forceState ? forceState === 'crossed' : crossed;
  const showHinted = forceState
    ? forceState === 'hinted'
    : Boolean((tutorial || hinted) && !selected);
  const showDisabled = forceState === 'disabled';
  const textColor = showCrossed || showDisabled
    ? colors.textMuted
    : showSelected
      ? colors.textOnPrimary
      : colors.text;
  // One object so iOS applies fontWeight and color together. A separate color
  // style is dropped on the digit that was just tapped, and it stays black.
  const textStyle = useMemo(() => {
    const style: TextStyle = {
      fontWeight: '700',
      fontSize,
      color: textColor,
      ...(showCrossed
        ? { textDecorationLine: 'line-through' as const, textDecorationColor: textColor }
        : null),
      ...(Platform.OS === 'web' ? ({ WebkitTextFillColor: textColor } as TextStyle) : null),
    };
    return style;
  }, [fontSize, showCrossed, textColor]);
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
              onPress();
            }
      }
      style={(state: HoverPress) => {
        const hovered = forceState
          ? forceState === 'hover' || forceState === 'pressed'
          : isHovered(state) && !showCrossed && !showDisabled;
        const pressed = forceState
          ? forceState === 'pressed'
          : state.pressed && !showCrossed && !showDisabled;
        return [
          styles.cell,
          layout.box,
          showHinted && styles.highlight,
          showSelected && styles.selected,
          showCrossed && styles.crossed,
          showDisabled && styles.disabledPreview,
          hovered && !showSelected && !showCrossed && styles.hover,
          pressed && styles.pressed,
          webButtonStyle,
        ];
      }}
    >
      <Text key={textColor} style={textStyle}>
        {value}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cell: {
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
    backgroundColor: colors.primarySoft,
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
