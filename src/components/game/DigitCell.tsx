import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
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
        },
        value: {
          fontSize,
        },
      }),
    [fontSize, size],
  );
  const frozen = Boolean(forceState);
  const showSelected = forceState ? forceState === 'selected' : selected;
  const showCrossed = forceState ? forceState === 'crossed' : crossed;
  const showHinted = forceState
    ? forceState === 'hinted'
    : Boolean((tutorial || hinted) && !selected);
  const showDisabled = forceState === 'disabled';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: showSelected, disabled: showCrossed || showDisabled }}
      disabled={showCrossed || showDisabled || frozen}
      onPress={
        frozen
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
        ];
      }}
    >
      <Text
        style={[
          styles.text,
          layout.value,
          showHinted && styles.textHighlight,
          showSelected && styles.textSelected,
          showCrossed && styles.textCrossed,
          showDisabled && styles.textDisabled,
        ]}
      >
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
    opacity: 0.55,
  },
  disabledPreview: {
    opacity: 0.4,
  },
  text: {
    fontWeight: '700',
    color: colors.text,
  },
  textSelected: {
    color: colors.textOnPrimary,
  },
  textHighlight: {
    color: colors.text,
  },
  textCrossed: {
    textDecorationLine: 'line-through',
    color: colors.textMuted,
  },
  textDisabled: {
    color: colors.textMuted,
  },
});
