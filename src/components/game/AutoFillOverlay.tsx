import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Modal, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors, radii, spacing, typography } from '../../theme';

type Props = {
  visible: boolean;
  progress: number; // 0..1
  pairsDone?: number;
  pairsTotal?: number;
};

export function AutoFillOverlay({ visible, progress, pairsDone = 0, pairsTotal = 0 }: Props) {
  const { t } = useTranslation();
  const pulse = useRef(new Animated.Value(0.7)).current;
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) {
      pulse.setValue(0.7);
      spin.setValue(0);
      return;
    }
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 700,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.72,
          duration: 700,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    const spinLoop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 1400,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    pulseLoop.start();
    spinLoop.start();
    return () => {
      pulseLoop.stop();
      spinLoop.stop();
    };
  }, [pulse, spin, visible]);

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });
  const pct = Math.max(0, Math.min(100, Math.round(progress * 100)));
  const motion = useMemo(
    () => ({
      ring: { transform: [{ scale: pulse }, { rotate }] },
      bar: StyleSheet.create({
        fill: { width: `${pct}%` },
      }).fill,
    }),
    [pct, pulse, rotate],
  );

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={() => undefined}>
      <View style={styles.overlay} pointerEvents="auto">
      <View style={styles.card}>
        <Animated.View style={[styles.ringOuter, motion.ring]}>
          <View style={styles.ringInner} />
        </Animated.View>
        <Text style={styles.title}>{t('game.autoBusyTitle')}</Text>
        <Text style={styles.subtitle}>
          {pairsTotal > 0
            ? t('game.autoBusyPairs', { done: pairsDone, total: pairsTotal })
            : t('game.autoBusyPlanning')}
        </Text>
        <View style={styles.barTrack}>
          <View style={[styles.barFill, motion.bar]} />
        </View>
        <Text style={styles.pct}>{pct}%</Text>
        <Text style={styles.hint}>{t('game.autoBusyHint')}</Text>
      </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(58, 42, 56, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 280,
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
    elevation: 8,
  },
  ringOuter: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 3,
    borderColor: colors.primarySoft,
    borderTopColor: colors.primary,
    borderRightColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  ringInner: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.primarySoft,
  },
  title: {
    ...typography.body,
    fontWeight: '700',
    textAlign: 'center',
  },
  subtitle: {
    ...typography.body,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
    color: colors.primaryDark,
  },
  hint: {
    ...typography.subtitle,
    fontSize: 13,
    textAlign: 'center',
  },
  barTrack: {
    marginTop: 8,
    width: '100%',
    height: 8,
    borderRadius: 999,
    backgroundColor: colors.surfaceSoft,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: colors.primary,
  },
  pct: {
    ...typography.label,
    color: colors.primaryDark,
  },
});
