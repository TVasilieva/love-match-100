import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { colors } from '../../theme';

const THUMB_SIZE = 22;
const TRACK_HEIGHT = 6;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function snapStep(value: number, step: number, min: number, max: number) {
  const stepped = Math.round((value - min) / step) * step + min;
  return clamp(stepped, min, max);
}

type Props = {
  value: number;
  minimumValue?: number;
  maximumValue?: number;
  step?: number;
  onChange: (value: number) => void;
  onSlidingStart?: () => void;
  onSlidingComplete?: (value: number) => void;
};

export function ScrollFriendlyVolumeSlider({
  value,
  minimumValue = 0,
  maximumValue = 1,
  step = 0.05,
  onChange,
  onSlidingStart,
  onSlidingComplete,
}: Props) {
  const [trackWidth, setTrackWidth] = useState(0);
  const valueRef = useRef(value);
  const startValue = useRef(value);
  const trackWidthRef = useRef(0);
  const draggingRef = useRef(false);
  const widthSv = useSharedValue(0);
  const ratioSv = useSharedValue(0);
  const draggingSv = useSharedValue(false);
  const startRatioSv = useSharedValue(0);

  const range = maximumValue - minimumValue;
  const ratio = range > 0 ? (value - minimumValue) / range : 0;

  useEffect(() => {
    valueRef.current = value;
    if (!draggingRef.current) {
      ratioSv.value = ratio;
    }
  }, [ratio, ratioSv, value]);

  useEffect(() => {
    trackWidthRef.current = trackWidth;
    widthSv.value = trackWidth;
  }, [trackWidth, widthSv]);

  const onLayout = (event: LayoutChangeEvent) => {
    setTrackWidth(event.nativeEvent.layout.width);
  };

  const valueFromX = useCallback(
    (x: number) => {
      const width = trackWidthRef.current;
      const travel = Math.max(0, width - THUMB_SIZE);
      if (travel <= 0) {
        return valueRef.current;
      }
      const t = clamp(x - THUMB_SIZE / 2, 0, travel) / travel;
      return snapStep(minimumValue + t * range, step, minimumValue, maximumValue);
    },
    [minimumValue, maximumValue, range, step],
  );

  const valueFromTranslation = useCallback(
    (translationX: number) => {
      const width = trackWidthRef.current;
      const travel = Math.max(0, width - THUMB_SIZE);
      if (travel <= 0) {
        return valueRef.current;
      }
      const delta = (translationX / travel) * range;
      return snapStep(startValue.current + delta, step, minimumValue, maximumValue);
    },
    [minimumValue, maximumValue, range, step],
  );

  const prepareDrag = useCallback(() => {
    draggingRef.current = true;
    startValue.current = valueRef.current;
    onSlidingStart?.();
  }, [onSlidingStart]);

  const applyChange = useCallback(
    (next: number) => {
      if (next === valueRef.current) {
        return;
      }
      valueRef.current = next;
      onChange(next);
    },
    [onChange],
  );

  const updateDrag = useCallback(
    (translationX: number) => {
      applyChange(valueFromTranslation(translationX));
    },
    [applyChange, valueFromTranslation],
  );

  const finishDrag = useCallback(
    (translationX: number) => {
      const next = valueFromTranslation(translationX);
      draggingRef.current = false;
      applyChange(next);
      onSlidingComplete?.(next);
    },
    [applyChange, onSlidingComplete, valueFromTranslation],
  );

  const tapAt = useCallback(
    (x: number) => {
      const next = valueFromX(x);
      applyChange(next);
      onSlidingComplete?.(next);
    },
    [applyChange, onSlidingComplete, valueFromX],
  );

  const gesture = useMemo(() => {
    const pan = Gesture.Pan()
      .activeOffsetX([-4, 4])
      .failOffsetY([-12, 12])
      .onStart(() => {
        draggingSv.value = true;
        startRatioSv.value = ratioSv.value;
        runOnJS(prepareDrag)();
      })
      .onUpdate((event) => {
        const travel = Math.max(0, widthSv.value - THUMB_SIZE);
        if (travel <= 0) {
          return;
        }
        const nextRatio = Math.min(1, Math.max(0, startRatioSv.value + event.translationX / travel));
        ratioSv.value = nextRatio;
        runOnJS(updateDrag)(event.translationX);
      })
      .onEnd((event) => {
        draggingSv.value = false;
        runOnJS(finishDrag)(event.translationX);
      })
      .onFinalize(() => {
        draggingSv.value = false;
      });

    const tap = Gesture.Tap()
      .maxDistance(10)
      .onEnd((event) => {
        const travel = Math.max(0, widthSv.value - THUMB_SIZE);
        if (travel > 0) {
          ratioSv.value = clamp(event.x - THUMB_SIZE / 2, 0, travel) / travel;
        }
        runOnJS(tapAt)(event.x);
      });

    return Gesture.Exclusive(pan, tap);
  }, [
    draggingSv,
    finishDrag,
    prepareDrag,
    ratioSv,
    startRatioSv,
    tapAt,
    updateDrag,
    widthSv,
  ]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${Math.max(0, Math.min(1, ratioSv.value)) * 100}%`,
  }));

  const thumbStyle = useAnimatedStyle(() => {
    const travel = Math.max(0, widthSv.value - THUMB_SIZE);
    return {
      transform: [{ translateX: travel * Math.max(0, Math.min(1, ratioSv.value)) }],
    };
  });

  return (
    <GestureDetector gesture={gesture}>
      <View
        style={styles.hit}
        onLayout={onLayout}
        accessibilityRole="adjustable"
        accessibilityValue={{
          min: minimumValue,
          max: maximumValue,
          now: value,
        }}
      >
        <View style={styles.track} pointerEvents="none">
          <Animated.View style={[styles.trackFill, fillStyle]} />
        </View>
        <Animated.View style={[styles.thumb, thumbStyle]} pointerEvents="none" />
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  hit: {
    width: '100%',
    height: 40,
    justifyContent: 'center',
  },
  track: {
    height: TRACK_HEIGHT,
    borderRadius: TRACK_HEIGHT,
    backgroundColor: colors.border,
    overflow: 'hidden',
  },
  trackFill: {
    height: TRACK_HEIGHT,
    borderRadius: TRACK_HEIGHT,
    backgroundColor: colors.primary,
  },
  thumb: {
    position: 'absolute',
    top: (40 - THUMB_SIZE) / 2,
    left: 0,
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.surface,
    shadowColor: colors.text,
    shadowOpacity: 0.12,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
});
