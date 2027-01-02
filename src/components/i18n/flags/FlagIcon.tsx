import React, { useId, useMemo } from 'react';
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
  const clipId = `flagClip${useId().replace(/:/g, '')}`;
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
          <ClipPath id={clipId}>
            <Rect x={0} y={0} width={w} height={h} rx={r} ry={r} />
          </ClipPath>
        </Defs>
        <G clipPath={`url(#${clipId})`}>{children}</G>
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

function starPath(cx: number, cy: number, outerR: number, rotationRad: number) {
  const innerR = outerR * 0.382;
  let d = '';
  for (let i = 0; i < 5; i += 1) {
    const out = rotationRad - Math.PI / 2 + (i * 2 * Math.PI) / 5;
    const inn = out + Math.PI / 5;
    const x1 = cx + Math.cos(out) * outerR;
    const y1 = cy + Math.sin(out) * outerR;
    const x2 = cx + Math.cos(inn) * innerR;
    const y2 = cy + Math.sin(inn) * innerR;
    d += `${i === 0 ? 'M' : 'L'}${x1} ${y1} L${x2} ${y2} `;
  }
  return `${d}Z`;
}

function FlagRu({ size }: { size: number }) {
  const w = size;
  const h = Math.round(size * 0.72);
  const band = h / 3;
  return (
    <Frame size={size}>
      <Rect x={0} y={0} width={w} height={band} fill="#FFFFFF" />
      <Rect x={0} y={band} width={w} height={band} fill="#0039A6" />
      <Rect x={0} y={band * 2} width={w} height={h - band * 2} fill="#D52B1E" />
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
      <Path d={`M0 0 L${w} ${h} M${w} 0 L0 ${h}`} stroke="#FFFFFF" strokeWidth={h * 0.2} />
      <Path d={`M0 0 L${w} ${h}`} stroke="#C8102E" strokeWidth={h * 0.07} />
      <Path d={`M${w} 0 L0 ${h}`} stroke="#C8102E" strokeWidth={h * 0.07} />
      <Path d={`M${w / 2} 0 V${h} M0 ${h / 2} H${w}`} stroke="#FFFFFF" strokeWidth={h * 0.28} />
      <Path d={`M${w / 2} 0 V${h} M0 ${h / 2} H${w}`} stroke="#C8102E" strokeWidth={h * 0.14} />
    </Frame>
  );
}

function FlagZh({ size }: { size: number }) {
  const w = size;
  const h = Math.round(size * 0.72);
  const gx = (x: number) => (x / 30) * w;
  const gy = (y: number) => (y / 20) * h;
  const big = { x: gx(5), y: gy(5) };
  const smallR = h / 20;
  const small = [
    { x: gx(10), y: gy(2) },
    { x: gx(12), y: gy(4) },
    { x: gx(12), y: gy(7) },
    { x: gx(10), y: gy(9) },
  ];
  return (
    <Frame size={size}>
      <Rect x={0} y={0} width={w} height={h} fill="#DE2910" />
      <Path d={starPath(big.x, big.y, (h * 3) / 20, 0)} fill="#FFDE00" />
      {small.map((star) => {
        const rotation = Math.atan2(big.y - star.y, big.x - star.x) + Math.PI / 2;
        return <Path key={`${star.x}-${star.y}`} d={starPath(star.x, star.y, smallR, rotation)} fill="#FFDE00" />;
      })}
    </Frame>
  );
}

function FlagJa({ size }: { size: number }) {
  const w = size;
  const h = Math.round(size * 0.72);
  return (
    <Frame size={size}>
      <Rect x={0} y={0} width={w} height={h} fill="#FFFFFF" />
      <Circle cx={w / 2} cy={h / 2} r={h * 0.3} fill="#BC002D" />
    </Frame>
  );
}

function Taegeuk({ cx, cy, r, angle }: { cx: number; cy: number; r: number; angle: number }) {
  const d = [
    `M ${cx} ${cy - r}`,
    `A ${r} ${r} 0 1 1 ${cx} ${cy + r}`,
    `A ${r / 2} ${r / 2} 0 1 1 ${cx} ${cy}`,
    `A ${r / 2} ${r / 2} 0 1 0 ${cx} ${cy - r}`,
    'Z',
  ].join(' ');
  return (
    <G transform={`rotate(${angle} ${cx} ${cy})`}>
      <Circle cx={cx} cy={cy} r={r} fill="#0047A0" />
      <Path d={d} fill="#CD2E3A" />
    </G>
  );
}

function Trigram({
  cx,
  cy,
  angle,
  bars,
  barLen,
  barW,
  gap,
}: {
  cx: number;
  cy: number;
  angle: number;
  bars: [boolean, boolean, boolean];
  barLen: number;
  barW: number;
  gap: number;
}) {
  const block = barW * 3 + gap * 2;
  return (
    <G transform={`rotate(${angle} ${cx} ${cy})`}>
      {bars.map((solid, index) => {
        const y = cy - block / 2 + index * (barW + gap);
        if (solid) {
          return <Rect key={index} x={cx - barLen / 2} y={y} width={barLen} height={barW} fill="#000000" />;
        }
        const piece = (barLen - gap) / 2;
        return (
          <G key={index}>
            <Rect x={cx - barLen / 2} y={y} width={piece} height={barW} fill="#000000" />
            <Rect x={cx + barLen / 2 - piece} y={y} width={piece} height={barW} fill="#000000" />
          </G>
        );
      })}
    </G>
  );
}

function FlagKo({ size }: { size: number }) {
  const w = size;
  const h = Math.round(size * 0.72);
  const cx = w / 2;
  const cy = h / 2;
  const r = h / 4;
  const barLen = h / 4;
  const barW = Math.max(1.45, h / 18);
  const gap = Math.max(0.7, barW * 0.42);
  const trigramW = barW * 3 + gap * 2;
  const dist = r + r / 2 + trigramW / 2;
  const diag = Math.atan2(h, w);
  const place = (sx: number, sy: number) => {
    const angle = Math.atan2(sy * h, sx * w);
    return {
      x: cx + Math.cos(angle) * dist,
      y: cy + Math.sin(angle) * dist,
      rot: (angle * 180) / Math.PI + 90,
    };
  };
  const geon = place(-1, -1);
  const gam = place(1, -1);
  const ri = place(-1, 1);
  const gon = place(1, 1);
  return (
    <Frame size={size}>
      <Rect x={0} y={0} width={w} height={h} fill="#FFFFFF" />
      <Taegeuk cx={cx} cy={cy} r={r} angle={(-diag * 180) / Math.PI} />
      <Trigram cx={geon.x} cy={geon.y} angle={geon.rot} bars={[true, true, true]} barLen={barLen} barW={barW} gap={gap} />
      <Trigram cx={gam.x} cy={gam.y} angle={gam.rot} bars={[false, true, false]} barLen={barLen} barW={barW} gap={gap} />
      <Trigram cx={ri.x} cy={ri.y} angle={ri.rot} bars={[true, false, true]} barLen={barLen} barW={barW} gap={gap} />
      <Trigram cx={gon.x} cy={gon.y} angle={gon.rot} bars={[false, false, false]} barLen={barLen} barW={barW} gap={gap} />
    </Frame>
  );
}

function FlagEs({ size }: { size: number }) {
  const w = size;
  const h = Math.round(size * 0.72);
  const stripe = h / 4;
  const armsH = h * 0.4;
  const armsW = armsH * 0.72;
  const ax = h * 0.5;
  const ay = h / 2;
  const shieldW = armsW * 0.62;
  const shieldH = armsH * 0.58;
  const shieldX = ax - shieldW / 2;
  const shieldY = ay - armsH * 0.08;
  return (
    <Frame size={size}>
      <Rect x={0} y={0} width={w} height={stripe} fill="#AA151B" />
      <Rect x={0} y={stripe} width={w} height={stripe * 2} fill="#F1BF00" />
      <Rect x={0} y={stripe * 3} width={w} height={stripe + 1} fill="#AA151B" />
      <Rect
        x={ax - armsW * 0.48}
        y={ay - armsH * 0.08}
        width={Math.max(1.2, armsW * 0.1)}
        height={armsH * 0.46}
        fill="#8E8A82"
      />
      <Rect
        x={ax + armsW * 0.38}
        y={ay - armsH * 0.08}
        width={Math.max(1.2, armsW * 0.1)}
        height={armsH * 0.46}
        fill="#8E8A82"
      />
      <Path
        d={`M${ax - armsW * 0.26} ${ay - armsH * 0.22} L${ax - armsW * 0.16} ${ay - armsH * 0.4} L${ax - armsW * 0.06} ${ay - armsH * 0.24} L${ax} ${ay - armsH * 0.46} L${ax + armsW * 0.06} ${ay - armsH * 0.24} L${ax + armsW * 0.16} ${ay - armsH * 0.4} L${ax + armsW * 0.26} ${ay - armsH * 0.22} Z`}
        fill="#B8860B"
      />
      <Path
        d={`M${shieldX} ${shieldY} h${shieldW} v${shieldH * 0.58} q0 ${shieldH * 0.42} ${-shieldW / 2} ${shieldH * 0.42} q${-shieldW / 2} 0 ${-shieldW / 2} ${-shieldH * 0.42} z`}
        fill="#AA151B"
        stroke="#6E1014"
        strokeWidth={0.4}
      />
      <Rect x={shieldX + 0.3} y={shieldY + 0.3} width={shieldW / 2 - 0.3} height={shieldH * 0.4} fill="#F1BF00" />
      <Rect x={shieldX + shieldW / 2} y={shieldY + 0.3} width={shieldW / 2 - 0.3} height={shieldH * 0.4} fill="#C60B1E" />
      <Rect x={shieldX + 0.3} y={shieldY + shieldH * 0.4} width={shieldW / 2 - 0.3} height={shieldH * 0.34} fill="#C60B1E" />
      <Rect
        x={shieldX + shieldW / 2}
        y={shieldY + shieldH * 0.4}
        width={shieldW / 2 - 0.3}
        height={shieldH * 0.34}
        fill="#F1BF00"
      />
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
