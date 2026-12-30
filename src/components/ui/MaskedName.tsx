import React from 'react';
import { StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import { colors } from '../../theme';
import { maskedNameLength } from '../../utils/maskName';
import { IconStar } from './Icons';

type MaskedNameProps = {
  name: string;
  size?: number;
  color?: string;
  style?: ViewStyle;
  /** Caps stars in tight rows (full length stays in a11y on PartnerName). */
  maxVisible?: number;
};

export function MaskedName({
  name,
  size = 16,
  color = colors.primaryDark,
  style,
  maxVisible,
}: MaskedNameProps) {
  const full = maskedNameLength(name);
  const count =
    maxVisible != null && maxVisible > 0 ? Math.min(full, maxVisible) : full;
  return (
    <View
      style={[styles.row, style]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {Array.from({ length: count }, (_, index) => (
        <IconStar key={index} size={size} color={color} />
      ))}
    </View>
  );
}

type PartnerNameProps = {
  name: string;
  hidden: boolean;
  textStyle?: TextStyle;
  starSize?: number;
  starColor?: string;
  numberOfLines?: number;
  ellipsizeMode?: 'head' | 'middle' | 'tail' | 'clip';
  maxVisibleStars?: number;
  style?: ViewStyle;
};

export function PartnerName({
  name,
  hidden,
  textStyle,
  starSize = 16,
  starColor = colors.primaryDark,
  numberOfLines,
  ellipsizeMode = 'tail',
  maxVisibleStars,
  style,
}: PartnerNameProps) {
  const trimmed = name.trim();
  if (!hidden) {
    return (
      <Text
        style={textStyle}
        numberOfLines={numberOfLines}
        ellipsizeMode={numberOfLines != null ? ellipsizeMode : undefined}
      >
        {trimmed}
      </Text>
    );
  }
  return (
    <MaskedName
      name={name}
      size={starSize}
      color={starColor}
      style={style}
      maxVisible={maxVisibleStars}
    />
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    gap: 1,
    overflow: 'hidden',
    maxWidth: '100%',
  },
});
