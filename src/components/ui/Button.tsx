import React, { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  ViewStyle,
} from 'react-native';
import { useMusicActions } from '../../context/MusicContext';
import { colors, radii, shadow, typography } from '../../theme';
import { HoverPress, isHovered } from '../../theme/press';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'gold';
export type ButtonForceState = 'default' | 'hover' | 'pressed' | 'disabled' | 'loading';

type Props = {
  title: string;
  /** Custom label, for example hollow stars in place of a hidden name */

  titleContent?: ReactNode;
  onPress?: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  /** Gallery / docs: freeze a visual state. */
  forceState?: ButtonForceState;
  style?: StyleProp<ViewStyle>;
  /** Shorter label for tight layouts (modals, toolbars). */
  compact?: boolean;
};

const VARIANT_BG = {
  primary: {
    default: 'bgPrimary',
    hover: 'bgPrimaryHover',
    pressed: 'bgPrimaryPressed',
  },
  secondary: {
    default: 'bgSecondary',
    hover: 'bgSecondaryHover',
    pressed: 'bgSecondaryPressed',
  },
  ghost: {
    default: 'bgGhost',
    hover: 'bgGhostHover',
    pressed: 'bgGhostPressed',
  },
  danger: {
    default: 'bgDanger',
    hover: 'bgDangerHover',
    pressed: 'bgDangerPressed',
  },
  gold: {
    default: 'bgGold',
    hover: 'bgGoldHover',
    pressed: 'bgGoldPressed',
  },
} as const;

const VARIANT_LABEL = {
  primary: 'labelOnPrimary',
  secondary: 'labelPrimaryDark',
  ghost: 'labelPrimaryDark',
  danger: 'labelOnPrimary',
  gold: 'labelOnPrimary',
} as const;

const VARIANT_OUTLINED: Partial<Record<ButtonVariant, true>> = {
  secondary: true,
};

const VARIANT_SHADOW: Partial<Record<ButtonVariant, true>> = {
  primary: true,
  secondary: true,
  danger: true,
  gold: true,
};

const VARIANT_SPINNER: Record<ButtonVariant, string> = {
  primary: colors.textOnPrimary,
  secondary: colors.primaryDark,
  ghost: colors.primaryDark,
  danger: colors.textOnPrimary,
  gold: colors.textOnPrimary,
};

export function Button({
  title,
  titleContent,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  forceState,
  style,
  compact = false,
}: Props) {
  const { playKeyClick } = useMusicActions();
  const frozen = Boolean(forceState);
  const showLoading = forceState === 'loading' || Boolean(loading);
  const showDisabled = forceState === 'disabled' || Boolean(disabled);
  const bgKeys = VARIANT_BG[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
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

        let bgKey: keyof typeof styles = bgKeys.default;
        if (pressed) {
          bgKey = bgKeys.pressed;
        } else if (hovered) {
          bgKey = bgKeys.hover;
        }

        return [
          styles.base,
          compact && styles.baseCompact,
          styles[bgKey],
          VARIANT_OUTLINED[variant] ? styles.outlined : null,
          VARIANT_OUTLINED[variant] ? styles.borderSecondary : null,
          VARIANT_SHADOW[variant] ? styles.withShadow : null,
          hovered && !pressed && styles.scaleHover,
          pressed && styles.scalePressed,
          (showDisabled || showLoading) && styles.disabled,
          style,
        ];
      }}
    >
      {showLoading ? (
        <ActivityIndicator color={VARIANT_SPINNER[variant]} />
      ) : titleContent ? (
        titleContent
      ) : (
        <Text
          style={[styles.label, styles[VARIANT_LABEL[variant]], compact && styles.labelCompact]}
          numberOfLines={compact ? 1 : undefined}
          adjustsFontSizeToFit={compact}
          minimumFontScale={compact ? 0.82 : undefined}
        >
          {title}
        </Text>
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
  borderSecondary: {
    borderColor: colors.borderStrong,
  },
  withShadow: {
    ...shadow.soft,
  },
  disabled: {
    opacity: 0.5,
  },
  scaleHover: {
    transform: [{ scale: 1.02 }],
  },
  scalePressed: {
    transform: [{ scale: 0.98 }],
  },
  bgPrimary: {
    backgroundColor: colors.primary,
  },
  bgPrimaryHover: {
    backgroundColor: colors.primaryDark,
  },
  bgPrimaryPressed: {
    backgroundColor: '#A83F6A',
  },
  bgSecondary: {
    backgroundColor: colors.buttonSecondaryFill,
  },
  bgSecondaryHover: {
    backgroundColor: colors.buttonSecondaryFillHover,
  },
  bgSecondaryPressed: {
    backgroundColor: colors.primarySoft,
  },
  bgGhost: {
    backgroundColor: 'transparent',
  },
  bgGhostHover: {
    backgroundColor: colors.surfaceSoft,
  },
  bgGhostPressed: {
    backgroundColor: colors.primarySoft,
  },
  bgDanger: {
    backgroundColor: colors.danger,
  },
  bgDangerHover: {
    backgroundColor: '#B94A66',
  },
  bgDangerPressed: {
    backgroundColor: '#9E3F58',
  },
  bgGold: {
    backgroundColor: colors.gold,
  },
  bgGoldHover: {
    backgroundColor: '#D4A45A',
  },
  bgGoldPressed: {
    backgroundColor: '#C4924A',
  },
  label: {
    textAlign: 'center',
    alignSelf: 'stretch',
  },
  labelOnPrimary: {
    ...typography.button,
    color: colors.textOnPrimary,
  },
  labelPrimaryDark: {
    ...typography.button,
    color: colors.primaryDark,
  },
  labelDefault: {
    ...typography.button,
    color: colors.text,
  },
  baseCompact: {
    minHeight: 44,
    paddingHorizontal: 10,
  },
  labelCompact: {
    fontSize: 14,
    lineHeight: 17,
  },
});
