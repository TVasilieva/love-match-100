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
};

export function MaskedName({
  name,
  size = 16,
  color = colors.primaryDark,
  style,
}: MaskedNameProps) {
  const count = maskedNameLength(name);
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
  style?: ViewStyle;
};

export function PartnerName({
  name,
  hidden,
  textStyle,
  starSize = 16,
  starColor = colors.primaryDark,
  numberOfLines,
  style,
}: PartnerNameProps) {
  if (!hidden) {
    return (
      <Text style={textStyle} numberOfLines={numberOfLines}>
        {name.trim()}
      </Text>
    );
  }
  return <MaskedName name={name} size={starSize} color={starColor} style={style} />;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    gap: 1,
  },
});
