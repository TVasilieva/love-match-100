import React from 'react';
import { Pressable, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import { colors, radii, typography } from '../../theme';
import { HoverPress, isHovered } from '../../theme/press';
import { IconCoin } from './CoinArt';

type Props = {
  label: string;
  onPress?: () => void;
  accessibilityLabel?: string;
  size?: 'sm' | 'md' | 'lg';
  style?: ViewStyle;
  textStyle?: TextStyle;
};

export function CoinBalancePill({
  label,
  onPress,
  accessibilityLabel,
  size = 'md',
  style,
  textStyle,
}: Props) {
  const icon = size === 'lg' ? 32 : size === 'sm' ? 16 : 20;
  const body = (
    <>
      <IconCoin size={icon} />
      <Text style={[size === 'lg' ? styles.labelLg : styles.label, textStyle]} numberOfLines={1}>
        {label}
      </Text>
    </>
  );

  if (!onPress) {
    return <View style={[styles.pill, size === 'lg' && styles.pillLg, style]}>{body}</View>;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      style={(state: HoverPress) => [
        styles.pill,
        size === 'lg' && styles.pillLg,
        isHovered(state) && styles.pillHover,
        style,
      ]}
    >
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingLeft: 4,
    paddingRight: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: colors.goldSoft,
    borderWidth: 1,
    borderColor: '#E8C878',
    maxWidth: '100%',
  },
  pillLg: {
    gap: 10,
    paddingLeft: 8,
    paddingRight: 16,
    paddingVertical: 10,
    alignSelf: 'center',
  },
  pillHover: {
    backgroundColor: '#FFE8B8',
  },
  label: {
    ...typography.label,
    fontSize: 14,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  labelLg: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.primaryDark,
    letterSpacing: -0.5,
  },
});