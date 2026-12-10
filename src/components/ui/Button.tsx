import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  ViewStyle,
} from 'react-native';
import { useMusic } from '../../context/MusicContext';
import { colors, radii, shadow, typography } from '../../theme';
import { HoverPress, isHovered } from '../../theme/press';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'gold';
export type ButtonForceState = 'default' | 'hover' | 'pressed' | 'disabled' | 'loading';

type Palette = {
  bg: string;
  hover: string;
  pressed: string;
  text: string;
  border?: string;
  shadow?: boolean;
};

type Props = {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  /** Gallery / docs: freeze a visual state. */
  forceState?: ButtonForceState;
  style?: ViewStyle;
};

const palettes: Record<ButtonVariant, Palette> = {
  primary: {
    bg: colors.primary,
    hover: colors.primaryDark,
    pressed: '#A83F6A',
    text: colors.textOnPrimary,
    shadow: true,
  },
  secondary: {
    bg: colors.buttonSecondaryFill,
    hover: colors.buttonSecondaryFillHover,
    pressed: colors.primarySoft,
    text: colors.primaryDark,
    border: colors.borderStrong,
    shadow: true,
  },
  ghost: {
    bg: 'transparent',
    hover: colors.surfaceSoft,
    pressed: colors.primarySoft,
    text: colors.primaryDark,
  },
  danger: {
    bg: colors.danger,
    hover: '#B94A66',
    pressed: '#9E3F58',
    text: colors.textOnPrimary,
    shadow: true,
  },
  gold: {
    bg: colors.gold,
    hover: '#D4A45A',
    pressed: '#C4924A',
    text: colors.text,
    shadow: true,
  },
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  forceState,
  style,
}: Props) {
  const { playKeyClick } = useMusic();
  const palette = palettes[variant];
  const frozen = Boolean(forceState);
  const showLoading = forceState === 'loading' || Boolean(loading);
  const showDisabled = forceState === 'disabled' || Boolean(disabled);

  return (
    <Pressable
      accessibilityRole="button"
      onPress={
        frozen
          ? undefined
          : () => {
              playKeyClick();
              onPress?.();
            }
      }
      disabled={showDisabled || showLoading || frozen}
      style={(state: HoverPress) => {
        const hovered = forceState
          ? forceState === 'hover' || forceState === 'pressed'
          : isHovered(state) && !showDisabled && !showLoading;
        const pressed = forceState
          ? forceState === 'pressed'
          : state.pressed && !showDisabled && !showLoading;

        let backgroundColor = palette.bg;
        if (pressed) {
          backgroundColor = palette.pressed;
        } else if (hovered) {
          backgroundColor = palette.hover;
        }

        return [
          styles.base,
          { backgroundColor },
          palette.border ? styles.outlined : null,
          palette.border ? { borderColor: palette.border } : null,
          palette.shadow ? shadow.soft : null,
          hovered && !pressed && { transform: [{ scale: 1.02 }] },
          pressed && { transform: [{ scale: 0.98 }] },
          (showDisabled || showLoading) && styles.disabled,
          style,
        ];
      }}
    >
      {showLoading ? (
        <ActivityIndicator color={palette.text} />
      ) : (
        <Text style={[typography.button, { color: palette.text }]}>{title}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 52,
    borderRadius: radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  outlined: {
    borderWidth: 2,
  },
  disabled: {
    opacity: 0.5,
  },
});
