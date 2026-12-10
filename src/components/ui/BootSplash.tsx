import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, radii, spacing, typography } from '../../theme';

type Props = {
  label?: string;
};

export function BootSplash({ label = 'Love Match 100' }: Props) {
  const pulse = useRef(new Animated.Value(0.85)).current;
  const fade = useRef(new Animated.Value(0)).current;
  const shimmer = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fade, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.08,
          duration: 900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.88,
          duration: 900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    ).start();

    Animated.loop(
      Animated.timing(shimmer, {
        toValue: 1,
        duration: 1600,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    ).start();
  }, [fade, pulse, shimmer]);

  const barTranslate = shimmer.interpolate({
    inputRange: [0, 1],
    outputRange: [-80, 80],
  });

  const fadeStyle = { opacity: fade };
  const pulseStyle = { transform: [{ scale: pulse }] };
  const shimmerStyle = { transform: [{ translateX: barTranslate }] };

  return (
    <LinearGradient colors={[colors.bgWarm, colors.bg, '#F3E8FF']} style={styles.fill}>
      <Animated.View style={[styles.center, fadeStyle]}>
        <Animated.Text style={[styles.heart, pulseStyle]}>♡</Animated.Text>
        <Text style={styles.title}>{label}</Text>
        <Text style={styles.sub}>Загружаем Love Match 100…</Text>
        <View style={styles.track}>
          <Animated.View style={[styles.thumb, shimmerStyle]} />
        </View>
      </Animated.View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    gap: 10,
  },
  heart: {
    fontSize: 64,
    color: colors.primary,
  },
  title: {
    ...typography.title,
    fontSize: 30,
    color: colors.lilacDeep,
  },
  sub: {
    ...typography.subtitle,
    textAlign: 'center',
  },
  track: {
    marginTop: spacing.md,
    width: 140,
    height: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.primarySoft,
    overflow: 'hidden',
  },
  thumb: {
    width: 56,
    height: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
  },
});
