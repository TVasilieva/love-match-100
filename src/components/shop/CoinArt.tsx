import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import { CoinPackTier } from '../../monetization/coins';

const GOLD = '#E8B86D';
const GOLD_DARK = '#C9923F';
const GOLD_LIGHT = '#FFF0C8';
const SACK = '#B67A4A';
const SACK_DARK = '#8E5A34';

type CoinIconProps = {
  size?: number;
};

function CoinDisc({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return (
    <>
      <Circle cx={cx} cy={cy + r * 0.08} r={r} fill={GOLD_DARK} opacity={0.35} />
      <Circle cx={cx} cy={cy} r={r} fill={GOLD} />
      <Circle cx={cx} cy={cy} r={r * 0.72} fill="none" stroke={GOLD_LIGHT} strokeWidth={r * 0.14} />
      <Circle cx={cx - r * 0.18} cy={cy - r * 0.22} r={r * 0.16} fill="#FFFFFF" opacity={0.45} />
    </>
  );
}

/** Small gold coin for chips and price tags. */
export function IconCoin({ size = 20 }: CoinIconProps) {
  const r = size * 0.42;
  const cx = size / 2;
  const cy = size / 2;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <CoinDisc cx={cx} cy={cy} r={r} />
    </Svg>
  );
}

type PackArtProps = {
  tier: CoinPackTier;
  size?: number;
  style?: ViewStyle;
};

/** Store art: single coin, pile, or sack — bigger tiers feel more valuable. */
export function CoinPackArt({ tier, size = 72, style }: PackArtProps) {
  if (tier === 'coin') {
    return (
      <View style={[styles.artBox, { width: size, height: size }, style]}>
        <Svg width={size} height={size} viewBox="0 0 72 72">
          <CoinDisc cx={36} cy={38} r={22} />
        </Svg>
      </View>
    );
  }

  if (tier === 'pile') {
    return (
      <View style={[styles.artBox, { width: size, height: size }, style]}>
        <Svg width={size} height={size} viewBox="0 0 72 72">
          <CoinDisc cx={22} cy={44} r={14} />
          <CoinDisc cx={38} cy={48} r={15} />
          <CoinDisc cx={52} cy={40} r={14} />
          <CoinDisc cx={30} cy={30} r={16} />
          <CoinDisc cx={48} cy={26} r={15} />
        </Svg>
      </View>
    );
  }

  return (
    <View style={[styles.artBox, { width: size, height: size }, style]}>
      <Svg width={size} height={size} viewBox="0 0 72 72">
        <Path
          d="M20 34c2-10 10-16 16-16s14 6 16 16c4 1 8 6 8 14 0 10-8 18-24 18S12 58 12 48c0-8 4-13 8-14z"
          fill={SACK}
        />
        <Path
          d="M28 20c0-6 4-10 8-10s8 4 8 10"
          fill="none"
          stroke={SACK_DARK}
          strokeWidth={3}
          strokeLinecap="round"
        />
        <Ellipse cx={36} cy={22} rx={10} ry={6} fill={SACK_DARK} opacity={0.35} />
        <CoinDisc cx={28} cy={28} r={9} />
        <CoinDisc cx={42} cy={26} r={10} />
        <CoinDisc cx={36} cy={20} r={8} />
        <Path d="M18 40h36" stroke={SACK_DARK} strokeWidth={2} opacity={0.4} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  artBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});