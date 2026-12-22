import React, { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, ViewStyle } from 'react-native';
import { useMusicActions } from '../../context/MusicContext';
import { colors, radii, typography } from '../../theme';
import { HoverPress, isHovered } from '../../theme/press';

export type IconButtonVariant = 'header' | 'toolbar';
export type IconButtonForceState = 'default' | 'hover' | 'pressed' | 'disabled';

type Props = {
  children: ReactNode;
  accessibilityLabel: string;
  onPress?: () => void;
  onLongPress?: () => void;
  label?: string;
  variant?: IconButtonVariant;
  disabled?: boolean;
  /** Gallery / docs: freeze a visual state. */
  forceState?: IconButtonForceState;
  style?: ViewStyle;
};

export function IconButton({
  children,
  accessibilityLabel,
  onPress,
  onLongPress,
  label,
  variant = 'header',
  disabled,
  forceState,
  style,
}: Props) {
  const { playKeyClick } = useMusicActions();
  const frozen = Boolean(forceState);
  const isDisabled = forceState === 'disabled' || Boolean(disabled);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: isDisabled }}
      disabled={isDisabled || frozen}
      onPress={
        frozen
          ? undefined
          : () => {
              playKeyClick();
              onPress?.();
            }
      }
      onLongPress={
        frozen
          ? undefined
          : () => {
              playKeyClick();
              onLongPress?.();
            }
      }
      style={(state: HoverPress) => {
        const hovered = forceState
          ? forceState === 'hover' || forceState === 'pressed'
          : isHovered(state) && !isDisabled;
        const pressed = forceState ? forceState === 'pressed' : state.pressed && !isDisabled;
        return [
          variant === 'toolbar' ? styles.toolbar : styles.header,
          hovered && (variant === 'toolbar' ? styles.toolbarHover : styles.headerHover),
          pressed && styles.pressed,
          isDisabled && styles.disabled,
          style,
        ];
      }}
    >
      {children}
      {label ? <Text style={styles.label}>{label}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: {
    minWidth: 40,
    height: 40,
    paddingHorizontal: 10,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  headerHover: {
    backgroundColor: colors.surfaceSoft,
  },
  toolbar: {
    width: 48,
    height: 48,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolbarHover: {
    backgroundColor: colors.buttonSecondaryFillHover,
  },
  pressed: {
    transform: [{ scale: 0.96 }],
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  disabled: {
    opacity: 0.4,
  },
  label: {
    ...typography.label,
    fontSize: 11,
    color: colors.primaryDark,
  },
});
