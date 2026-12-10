import { useEffect, useRef, useState } from 'react';
import { Animated, Easing } from 'react-native';

/** Swaps a hook line with a short dip so the next phrase feels like a tap on the shoulder. */
export function useRotatingLine(lines: string[], intervalMs = 1650) {
  const [index, setIndex] = useState(0);
  const opacity = useRef(new Animated.Value(1)).current;
  const shift = useRef(new Animated.Value(0)).current;
  const key = lines.join('\u0001');

  useEffect(() => {
    setIndex(0);
    opacity.setValue(1);
    shift.setValue(0);
    if (lines.length < 2) {
      return undefined;
    }
    let alive = true;
    const id = setInterval(() => {
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 0,
          duration: 180,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(shift, {
          toValue: -10,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (!finished || !alive) {
          return;
        }
        setIndex((current) => (current + 1) % lines.length);
        shift.setValue(12);
        Animated.parallel([
          Animated.timing(opacity, {
            toValue: 1,
            duration: 280,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(shift, {
            toValue: 0,
            duration: 280,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]).start();
      });
    }, intervalMs);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [intervalMs, key, lines.length, opacity, shift]);

  return {
    text: lines[index] ?? lines[0] ?? '',
    style: { opacity, transform: [{ translateY: shift }] },
  };
}
