import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Path, Rect } from 'react-native-svg';
import { AppLanguage } from '../../../i18n';
import { colors, radii } from '../../../theme';

type Props = {
  code: AppLanguage;
  size?: number;
};

function Frame({ size, children }: { size: number; children: React.ReactNode }) {
  const w = size;
  const h = Math.round(size * 0.72);
  const r = Math.max(3, size * 0.14);
  const frame = useMemo(
    () =>
      StyleSheet.create({
        size: {
          width: w,
          height: h,
          borderRadius: r,
        },
      }),
    [h, r, w],
  );
  return (
    <View style={[styles.wrap, frame.size]}>
      <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        <Defs>
          <ClipPath id="flagClip">
            <Rect x={0} y={0} width={w} height={h} rx={r} ry={r} />
          </ClipPath>
        </Defs>
        <G clipPath="url(#flagClip)">{children}</G>
        <Rect
          x={0.4}
          y={0.4}
          width={w - 0.8}
          height={h - 0.8}
          rx={r}
          ry={r}
          fill="none"
          stroke="rgba(58,42,56,0.12)"
          strokeWidth={0.8}
        />
      </Svg>
    </View>
  );
}

function FlagRu({ size }: { size: number }) {
  const w = size;
  const h = Math.round(size * 0.72);
  const band = h / 3;
  return (
    <Frame size={size}>
      <Rect x={0} y={0} width={w} height={band} fill="#FFFFFF" />
      <Rect x={0} y={band} width={w} height={band} fill="#0039A6" />
      <Rect x={0} y={band * 2} width={w} height={band + 1} fill="#D52B1E" />
    </Frame>
  );
}

function FlagUk({ size }: { size: number }) {
  const w = size;
  const h = Math.round(size * 0.72);
  return (
    <Frame size={size}>
      <Rect x={0} y={0} width={w} height={h / 2} fill="#0057B7" />
      <Rect x={0} y={h / 2} width={w} height={h / 2 + 1} fill="#FFD700" />
    </Frame>
  );
}

function FlagEn({ size }: { size: number }) {
  const w = size;
  const h = Math.round(size * 0.72);
  return (
    <Frame size={size}>
      <Rect x={0} y={0} width={w} height={h} fill="#012169" />
      <Path d={`M0,0 L${w},${h} M${w},0 L0,${h}`} stroke="#FFFFFF" strokeWidth={h * 0.22} />
      <Path d={`M0,0 L${w},${h} M${w},0 L0,${h}`} stroke="#C8102E" strokeWidth={h * 0.1} />
      <Path d={`M${w / 2},0 V${h} M0,${h / 2} H${w}`} stroke="#FFFFFF" strokeWidth={h * 0.28} />
      <Path d={`M${w / 2},0 V${h} M0,${h / 2} H${w}`} stroke="#C8102E" strokeWidth={h * 0.14} />
    </Frame>
  );
}

function FlagZh({ size }: { size: number }) {
  const w = size;
  const h = Math.round(size * 0.72);
  return (
    <Frame size={size}>
      <Rect x={0} y={0} width={w} height={h} fill="#DE2910" />
      <Path
        d={`M${w * 0.18},${h * 0.28} l${w * 0.04},${h * 0.12} ${w * 0.12},0 -${w * 0.1},${h * 0.08} ${w * 0.04},${h * 0.12} -${w * 0.1},-${h * 0.08} -${w * 0.1},${h * 0.08} ${w * 0.04},-${h * 0.12} -${w * 0.1},-${h * 0.08} ${w * 0.12},0 z`}
        fill="#FFDE00"
      />
      <Circle cx={w * 0.42} cy={h * 0.18} r={size * 0.035} fill="#FFDE00" />
      <Circle cx={w * 0.5} cy={h * 0.3} r={size * 0.035} fill="#FFDE00" />
      <Circle cx={w * 0.5} cy={h * 0.46} r={size * 0.035} fill="#FFDE00" />
      <Circle cx={w * 0.42} cy={h * 0.58} r={size * 0.035} fill="#FFDE00" />
    </Frame>
  );
}

function FlagJa({ size }: { size: number }) {
  const w = size;
  const h = Math.round(size * 0.72);
  return (
    <Frame size={size}>
      <Rect x={0} y={0} width={w} height={h} fill="#FFFFFF" />
      <Circle cx={w / 2} cy={h / 2} r={Math.min(w, h) * 0.28} fill="#BC002D" />
    </Frame>
  );
}

function FlagKo({ size }: { size: number }) {
  const w = size;
  const h = Math.round(size * 0.72);
  return (
    <Frame size={size}>
      <Rect x={0} y={0} width={w} height={h} fill="#FFFFFF" />
      <Circle cx={w / 2} cy={h / 2} r={Math.min(w, h) * 0.22} fill="#CD2E3A" />
      <Path
        d={`M${w / 2 - Math.min(w, h) * 0.22},${h / 2} a${Math.min(w, h) * 0.22},${Math.min(w, h) * 0.22} 0 0 0 ${Math.min(w, h) * 0.44},0`}
        fill="#0047A0"
      />
      <Path
        d={`M${w * 0.18},${h * 0.22} L${w * 0.32},${h * 0.32} M${w * 0.16},${h * 0.28} L${w * 0.3},${h * 0.38}`}
        stroke="#000000"
        strokeWidth={1.4}
      />
      <Path
        d={`M${w * 0.68},${h * 0.22} L${w * 0.82},${h * 0.32} M${w * 0.7},${h * 0.28} L${w * 0.84},${h * 0.38}`}
        stroke="#000000"
        strokeWidth={1.4}
      />
      <Path
        d={`M${w * 0.18},${h * 0.68} L${w * 0.32},${h * 0.58} M${w * 0.16},${h * 0.74} L${w * 0.3},${h * 0.64}`}
        stroke="#000000"
        strokeWidth={1.4}
      />
      <Path
        d={`M${w * 0.68},${h * 0.68} L${w * 0.82},${h * 0.58} M${w * 0.7},${h * 0.74} L${w * 0.84},${h * 0.64}`}
        stroke="#000000"
        strokeWidth={1.4}
      />
    </Frame>
  );
}

function FlagEs({ size }: { size: number }) {
  const w = size;
  const h = Math.round(size * 0.72);
  return (
    <Frame size={size}>
      <Rect x={0} y={0} width={w} height={h * 0.25} fill="#AA151B" />
      <Rect x={0} y={h * 0.25} width={w} height={h * 0.5} fill="#F1BF00" />
      <Rect x={0} y={h * 0.75} width={w} height={h * 0.25 + 1} fill="#AA151B" />
      <Rect x={w * 0.18} y={h * 0.38} width={w * 0.16} height={h * 0.24} rx={1} fill="#AD1519" />
    </Frame>
  );
}

const MAP: Record<AppLanguage, React.FC<{ size: number }>> = {
  ru: FlagRu,
  uk: FlagUk,
  en: FlagEn,
  zh: FlagZh,
  ja: FlagJa,
  ko: FlagKo,
  es: FlagEs,
};

export function FlagIcon({ code, size = 22 }: Props) {
  const Comp = MAP[code] ?? FlagEn;
  return <Comp size={size} />;
}

const styles = StyleSheet.create({
  wrap: {
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderRadius: radii.sm,
  },
});
