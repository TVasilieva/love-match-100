import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Svg, { Ellipse, Path } from 'react-native-svg';
import Animated, {
  Easing,
  cancelAnimation,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

const MAX_BURSTS = 16;

type Burst = {
  id: number;
  x: number;
  y: number;
  seed: number;
};

type BubbleSpec = {
  size: number;
  ox: number;
  oy: number;
  delay: number;
  fill: string;
  stroke: string;
};

type HeartSpec = {
  size: number;
  x: number;
  y: number;
  color: string;
  phase: number;
  freq: number;
  amp: number;
  orbit: number;
  spin: number;
  delay: number;
};

type ClusterSpec = {
  duration: number;
  distance: number;
  lift: number;
  driftAmp: number;
  driftFreq: number;
  bubbles: BubbleSpec[];
  hearts: HeartSpec[];
};

const PINK = ['#E56B9A', '#F48CB4', '#E989B0'];
const PURPLE = ['#B79AD9', '#9A78C8', '#C9A6E4'];

/** Classic heart silhouette (viewBox 0 0 24 24). */
const HEART_SILHOUETTE =
  'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z';

const SpawnContext = createContext<(x: number, y: number) => void>(() => undefined);

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildSpec(seed: number, originY: number): ClusterSpec {
  const rand = mulberry32(seed || 1);
  const main = 70 + rand() * 18;
  const distance = Math.max(originY + 200, 360);
  const heartCount = 4 + Math.floor(rand() * 2);
  const hearts: HeartSpec[] = Array.from({ length: heartCount }, () => {
    const angle = rand() * Math.PI * 2;
    const radius = 30 + rand() * 34;
    const pink = rand() > 0.42;
    const palette = pink ? PINK : PURPLE;
    return {
      size: 9 + rand() * 8,
      x: Math.cos(angle) * radius + (rand() - 0.5) * 16,
      y: Math.sin(angle) * radius + (rand() - 0.5) * 16,
      color: palette[Math.floor(rand() * palette.length)],
      phase: rand() * Math.PI * 2,
      freq: 9 + rand() * 10,
      amp: 7 + rand() * 10,
      orbit: (rand() > 0.5 ? 1 : -1) * (1.4 + rand() * 2.6),
      spin: (rand() > 0.5 ? 1 : -1) * (70 + rand() * 160),
      delay: 0,
    };
  });

  return {
    duration: Math.round(Math.min(1250, Math.max(850, distance * 0.85))),
    distance,
    lift: 0.92 + rand() * 0.2,
    driftAmp: (18 + rand() * 28) * (rand() > 0.5 ? 1 : -1),
    driftFreq: 5 + rand() * 4.5,
    bubbles: [
      {
        size: main,
        ox: 0,
        oy: 0,
        delay: 0,
        fill: 'rgba(229, 107, 154, 0.32)',
        stroke: 'rgba(255, 236, 244, 0.95)',
      },
      {
        size: main * (0.58 + rand() * 0.1),
        ox: -18 - rand() * 14,
        oy: 10 + rand() * 12,
        delay: 0.02,
        fill: 'rgba(244, 160, 196, 0.3)',
        stroke: 'rgba(255, 228, 238, 0.9)',
      },
      {
        size: main * (0.38 + rand() * 0.08),
        ox: 14 + rand() * 12,
        oy: -14 - rand() * 10,
        delay: 0.04,
        fill: 'rgba(255, 190, 216, 0.38)',
        stroke: 'rgba(255, 255, 255, 0.85)',
      },
    ],
    hearts,
  };
}

function riseAmount(p: number) {
  'worklet';
  const u = Math.min(1, Math.max(0, p));
  return 1 - Math.pow(1 - u, 2.2);
}

function inflateScale(p: number, start: number) {
  'worklet';
  if (p <= start) {
    return 0.65;
  }
  const u = Math.min(1, (p - start) / 0.08);
  const c1 = 1.1;
  const c3 = c1 + 1;
  const back = 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
  return Math.max(0.65, back);
}

function HeartBubble({
  progress,
  spec,
  originX,
  originY,
  flight,
}: {
  progress: SharedValue<number>;
  spec: BubbleSpec;
  originX: number;
  originY: number;
  flight: { distance: number; lift: number; driftAmp: number; driftFreq: number };
}) {
  const height = spec.size * 0.92;
  const strokeW = Math.max(1.5, spec.size * 0.028);
  const style = useAnimatedStyle(() => {
    const p = progress.value;
    const rise = riseAmount(p) * flight.distance * flight.lift;
    const drift = Math.sin(p * flight.driftFreq) * flight.driftAmp * Math.min(1, p / 0.3);
    const flutter = Math.sin(p * flight.driftFreq * 1.6) * 7 * p;
    const fade = p < 0.86 ? 1 : Math.max(0, 1 - (p - 0.86) / 0.14);
    return {
      opacity: fade,
      transform: [
        { translateX: drift },
        { translateY: -rise + flutter },
        { scale: inflateScale(p, spec.delay) },
      ],
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.heartBubble,
        webPass,
        {
          left: originX + spec.ox - spec.size / 2,
          top: originY + spec.oy - height / 2,
          width: spec.size,
          height,
        },
        style,
      ]}
    >
      <Svg width={spec.size} height={height} viewBox="0 0 24 24" pointerEvents="none">
        <Path
          d={HEART_SILHOUETTE}
          fill={spec.fill}
          stroke={spec.stroke}
          strokeWidth={strokeW}
          strokeLinejoin="round"
        />
        <Ellipse
          cx={8.2}
          cy={7.4}
          rx={2.2}
          ry={1.35}
          fill="rgba(255,255,255,0.62)"
          transform="rotate(-28 8.2 7.4)"
        />
      </Svg>
    </Animated.View>
  );
}

function HeartBit({
  progress,
  spec,
  originX,
  originY,
  flight,
}: {
  progress: SharedValue<number>;
  spec: HeartSpec;
  originX: number;
  originY: number;
  flight: { distance: number; lift: number; driftAmp: number; driftFreq: number };
}) {
  const style = useAnimatedStyle(() => {
    const p = progress.value;
    const local = Math.max(0, (p - spec.delay) / (1 - spec.delay));
    const spread = Math.min(1, local / 0.22);
    const eased = spread * spread * (3 - 2 * spread);
    const spin = local * spec.orbit;
    const baseX = spec.x * Math.cos(spin) - spec.y * Math.sin(spin) * 0.45;
    const baseY = spec.y * Math.cos(spin * 0.85) + spec.x * Math.sin(spin) * 0.45;
    const jx = Math.sin(local * spec.freq + spec.phase) * spec.amp;
    const jy = Math.cos(local * spec.freq * 1.15 + spec.phase) * spec.amp * 0.85;
    const rise = riseAmount(p) * flight.distance * flight.lift;
    const drift = Math.sin(p * flight.driftFreq) * flight.driftAmp * Math.min(1, p / 0.3);
    const flutter = Math.sin(p * flight.driftFreq * 1.6) * 7 * p;
    const pop = Math.min(1, 0.7 + local / 0.05);
    const fade = local < 0.8 ? 1 : Math.max(0, 1 - (local - 0.8) / 0.2);
    return {
      opacity: pop * fade,
      transform: [
        { translateX: baseX * eased + jx + drift },
        { translateY: baseY * eased + jy - rise + flutter },
        { rotate: `${spec.spin * local + jx}deg` },
        { scale: 0.45 + pop * 0.55 },
      ],
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.heart,
        webPass,
        {
          left: originX - spec.size / 2,
          top: originY - spec.size / 2,
          width: spec.size,
          height: spec.size,
        },
        style,
      ]}
    >
      <Text
        pointerEvents="none"
        selectable={false}
        allowFontScaling={false}
        style={[styles.heartGlyph, { fontSize: spec.size, lineHeight: spec.size + 1, color: spec.color }]}
      >
        ♥
      </Text>
    </Animated.View>
  );
}

function BurstView({ burst, onDone }: { burst: Burst; onDone: (id: number) => void }) {
  const progress = useSharedValue(0);
  const spec = useMemo(() => buildSpec(burst.seed, burst.y), [burst.seed, burst.y]);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useLayoutEffect(() => {
    const burstId = burst.id;
    // Keep the ref out of the worklet closure. Passing the ref freezes it, and
    // the next render can no longer update onDone.
    const notifyDone = (id: number) => {
      onDoneRef.current(id);
    };
    progress.value = withTiming(1, { duration: spec.duration, easing: Easing.linear }, (finished) => {
      if (finished) {
        runOnJS(notifyDone)(burstId);
      }
    });
    return () => {
      cancelAnimation(progress);
    };
  }, [burst.id, progress, spec.duration]);

  const flight = useMemo(
    () => ({
      distance: spec.distance,
      lift: spec.lift,
      driftAmp: spec.driftAmp,
      driftFreq: spec.driftFreq,
    }),
    [spec.distance, spec.driftAmp, spec.driftFreq, spec.lift],
  );

  return (
    <>
      {spec.bubbles.map((bubble, index) => (
        <HeartBubble
          key={`b-${burst.id}-${index}`}
          progress={progress}
          spec={bubble}
          originX={burst.x}
          originY={burst.y}
          flight={flight}
        />
      ))}
      {spec.hearts.map((heart, index) => (
        <HeartBit
          key={`h-${burst.id}-${index}`}
          progress={progress}
          spec={heart}
          originX={burst.x}
          originY={burst.y}
          flight={flight}
        />
      ))}
    </>
  );
}

export function useSpawnMatchBubbles() {
  return useContext(SpawnContext);
}

type Measurable = {
  measureInWindow: (callback: (x: number, y: number, width: number, height: number) => void) => void;
};

export function MatchBubbleProvider({ children }: { children: React.ReactNode }) {
  const [bursts, setBursts] = useState<Burst[]>([]);
  const layerRef = useRef<Measurable | null>(null);
  const layerOriginRef = useRef<{ x: number; y: number } | null>(null);
  const idRef = useRef(1);

  const remove = useCallback((id: number) => {
    setBursts((prev) => prev.filter((burst) => burst.id !== id));
  }, []);

  const refreshLayerOrigin = useCallback(() => {
    const layer = layerRef.current as
      | {
          measureInWindow?: (callback: (x: number, y: number, width: number, height: number) => void) => void;
          getBoundingClientRect?: () => { x: number; y: number; width: number; height: number };
        }
      | null;
    const rect = layer?.getBoundingClientRect?.();
    if (rect) {
      layerOriginRef.current = { x: rect.x, y: rect.y };
      return;
    }
    layer?.measureInWindow?.((hx, hy) => {
      layerOriginRef.current = { x: hx, y: hy };
    });
  }, []);

  useEffect(() => {
    refreshLayerOrigin();
  }, [refreshLayerOrigin]);

  const spawn = useCallback((x: number, y: number) => {
    const place = (localX: number, localY: number) => {
      setBursts((prev) => {
        const next = [
          ...prev,
          { id: idRef.current++, x: localX, y: localY, seed: (Math.random() * 1e9) | 0 },
        ];
        return next.length > MAX_BURSTS ? next.slice(next.length - MAX_BURSTS) : next;
      });
    };
    const cached = layerOriginRef.current;
    if (cached) {
      place(x - cached.x, y - cached.y);
      return;
    }
    const layer = layerRef.current as
      | {
          measureInWindow?: (callback: (x: number, y: number, width: number, height: number) => void) => void;
          getBoundingClientRect?: () => { x: number; y: number; width: number; height: number };
        }
      | null;
    const rect = layer?.getBoundingClientRect?.();
    if (rect) {
      layerOriginRef.current = { x: rect.x, y: rect.y };
      place(x - rect.x, y - rect.y);
      return;
    }
    if (layer?.measureInWindow) {
      layer.measureInWindow((hx, hy) => {
        layerOriginRef.current = { x: hx, y: hy };
        place(x - hx, y - hy);
      });
      return;
    }
    place(x, y);
  }, []);

  return (
    <SpawnContext.Provider value={spawn}>
      <View style={styles.host}>
        {children}
        <View
          ref={(node) => {
            layerRef.current = node as unknown as Measurable | null;
          }}
          onLayout={refreshLayerOrigin}
          pointerEvents="none"
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          collapsable={false}
          style={[styles.layer, webPass]}
        >
          {bursts.map((burst) => (
            <BurstView key={burst.id} burst={burst} onDone={remove} />
          ))}
        </View>
      </View>
    </SpawnContext.Provider>
  );
}

const webPass =
  Platform.OS === 'web'
    ? ({ pointerEvents: 'none', userSelect: 'none' } as const)
    : null;

const styles = StyleSheet.create({
  host: {
    flex: 1,
  },
  layer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 80,
    overflow: 'visible',
  },
  heartBubble: {
    position: 'absolute',
  },
  heart: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heartGlyph: {
    fontWeight: '700',
    textAlign: 'center',
  },
});
