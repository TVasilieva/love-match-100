import React from 'react';
import { Platform, Pressable, StyleSheet } from 'react-native';
import { colors, radii } from '../../theme';
import { HoverPress, isHovered } from '../../theme/press';
import { IconBack } from './Icons';

type Props = {
  onPress?: () => void;
  accessibilityLabel?: string;
};

export function HeaderBack({ onPress, accessibilityLabel = 'Back' }: Props) {
  if (!onPress) {
    return null;
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      hitSlop={{ top: 10, bottom: 10, left: 12, right: 12 }}
      style={(state: HoverPress) => [styles.hit, isHovered(state) && styles.hover]}
    >
      <IconBack size={24} color={colors.primaryDark} strokeWidth={2.85} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hit: {
    width: 44,
    height: 44,
    marginLeft: Platform.OS === 'ios' ? 4 : 0,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hover: {
    backgroundColor: colors.surfaceSoft,
  },
});
