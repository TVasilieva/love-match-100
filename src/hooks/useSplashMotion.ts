import { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import { colors } from '../theme';

const DRIFTERS = [
  { left: '7%', size: 18, delay: 0, duration: 5400, color: colors.primary, glyph: '♡' },
  { left: '18%', size: 12, delay: 700, duration: 6200, color: colors.gold, glyph: '✦' },
  { left: '78%', size: 20, delay: 200, duration: 5800, color: colors.lilac, glyph: '♡' },
  { left: '88%', size: 11, delay: 1100, duration: 5000, color: colors.primaryDark, glyph: '✦' },
  { left: '30%', size: 14, delay: 1500, duration: 6600, color: colors.primary, glyph: '♡' },
  { left: '64%', size: 16, delay: 400, duration: 5700, color: colors.gold, glyph: '♡' },
  { left: '48%', size: 10, delay: 1900, duration: 6100, color: colors.lilacDeep, glyph: '✦' },
  { left: '92%', size: 15, delay: 900, duration: 5300, color: colors.primarySoft, glyph: '♡' },
] as const;

/** Logo lands with a spring, then the ring and glow keep breathing. */
export function useLogoPop() {
  const scale = useRef(new Animated.Value(0.35)).current;
  const glow = useRef(new Animated.Value(0.25)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const glowScale = useRef(
    glow.interpolate({ inputRange: [0.28, 1], outputRange: [0.92, 1.08] }),
  ).current;
  const spinDeg = useRef(
    spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }),
  ).current;

  useEffect(() => {
    const entrance = Animated.spring(scale, {
      toValue: 1,
      friction: 4.2,
      tension: 78,
      useNativeDriver: true,
    });
    const breath = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, {
          toValue: 1,
          duration: 880,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(glow, {
          toValue: 0.28,
          duration: 880,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    const orbit = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 12000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    entrance.start();
    breath.start();
    orbit.start();
    return () => {
      entrance.stop();
      breath.stop();
      orbit.stop();
    };
  }, [glow, scale, spin]);

  return {
    logoStyle: { transform: [{ scale }] },
    glowStyle: { opacity: glow, transform: [{ scale: glowScale }] },
    spinStyle: { transform: [{ rotate: spinDeg }] },
  };
}

/** Hearts and sparks drift up the way a match-3 menu does. */
export function useDrifters() {
  const motion = useRef(
    DRIFTERS.map(() => {
      const value = new Animated.Value(0);
      return {
        value,
        translateY: value.interpolate({ inputRange: [0, 1], outputRange: [48, -560] }),
        opacity: value.interpolate({
          inputRange: [0, 0.12, 0.78, 1],
          outputRange: [0, 0.9, 0.9, 0],
        }),
      };
    }),
  ).current;

  useEffect(() => {
    const loops = motion.map((item, index) => {
      const spec = DRIFTERS[index];
      return Animated.loop(
        Animated.sequence([
          Animated.delay(spec.delay),
          Animated.timing(item.value, {
            toValue: 1,
            duration: spec.duration,
            easing: Easing.linear,
            useNativeDriver: true,
          }),
          Animated.timing(item.value, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ]),
      );
    });
    loops.forEach((loop) => loop.start());
    return () => loops.forEach((loop) => loop.stop());
  }, [motion]);

  return DRIFTERS.map((spec, index) => ({
    spec,
    style: {
      transform: [{ translateY: motion[index].translateY }],
      opacity: motion[index].opacity,
    },
  }));
}

/** A gold glint running along the load bar. */
export function useBarShimmer() {
  const travel = useRef(new Animated.Value(0)).current;
  const translateX = useRef(
    travel.interpolate({ inputRange: [0, 1], outputRange: [-80, 260] }),
  ).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(travel, {
        toValue: 1,
        duration: 1100,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [travel]);

  return { transform: [{ translateX }] };
}
