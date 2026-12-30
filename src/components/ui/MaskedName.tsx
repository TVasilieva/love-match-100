import React, { useState } from 'react';
import { StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import { colors } from '../../theme';
import { MASKED_STAR_GAP, maskedNameLength, starsThatFit } from '../../utils/maskName';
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
  const [boxW, setBoxW] = useState(0);
  const full = maskedNameLength(name);
  const hardCap = maxVisible != null && maxVisible > 0 ? Math.min(full, maxVisible) : full;
  const count = boxW > 0 ? Math.min(hardCap, starsThatFit(boxW, size)) : 0;
  return (
    <View
      style={[styles.slot, { minHeight: size }, style]}
      onLayout={(event) => {
        const next = event.nativeEvent.layout.width;
        setBoxW((prev) => (Math.abs(prev - next) < 0.5 ? prev : next));
      }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View style={styles.row}>
        {Array.from({ length: count }, (_, index) => (
          <IconStar key={index} size={size} color={color} />
        ))}
      </View>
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
  slot: {
    alignSelf: 'stretch',
    width: '100%',
    minWidth: 0,
    flexShrink: 1,
    overflow: 'hidden',
    justifyContent: 'center',
    maxWidth: '100%',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: MASKED_STAR_GAP,
  },
});
