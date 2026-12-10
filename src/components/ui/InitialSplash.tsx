import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useInitialProgress } from '../../hooks/useInitialProgress';
import { useLandscape } from '../../hooks/useLandscape';
import { useRotatingLine } from '../../hooks/useRotatingLine';
import { useSplashAnthem } from '../../hooks/useSplashAnthem';
import { useBarShimmer, useDrifters, useLogoPop } from '../../hooks/useSplashMotion';
import { colors, radii, shadow, spacing, typography } from '../../theme';

export type InitialSplashProps = {
  /** Auth and translations are ready. The bar still plays out its beat first. */
  ready?: boolean;
  onFinished?: () => void;
  /** Keep the load cycling so Storybook can stay on this screen. */
  loop?: boolean;
};

const FALLBACK_HOOKS = [
  'Есть человек, о котором думаешь слишком часто?',
  'Цифры уже знают, куда это клонится.',
  'Одно имя. Одна дата. Один ответ.',
  'Не пролистывай. Загадай.',
  'Сердце считает быстрее, чем ты.',
];

const FALLBACK_PHASES = ['Открываем колоду', 'Мешаем цифры', 'Ищем вашу пару', 'Почти готово'];

const FALLBACK_TAP = 'Нажми — и музыка заведётся';

function asLines(value: unknown, fallback: string[]) {
  if (Array.isArray(value) && value.length > 0 && value.every((item) => typeof item === 'string')) {
    return value as string[];
  }
  return fallback;
}

function LogoMark() {
  return (
    <View style={styles.badge}>
      <View style={styles.heart}>
        <View style={styles.lobeLeft} />
        <View style={styles.lobeRight} />
        <View style={styles.heartPoint} />
      </View>
      <View style={styles.spark}>
        <View style={styles.sparkBar} />
        <View style={[styles.sparkBar, styles.sparkBarCross]} />
      </View>
    </View>
  );
}

export function InitialSplash({ ready = false, onFinished, loop = false }: InitialSplashProps) {
  const { t, i18n } = useTranslation();
  const landscape = useLandscape();
  const { progress, done } = useInitialProgress(ready, loop);
  const { blocked, unlock } = useSplashAnthem(true);
  const { logoStyle, glowStyle, spinStyle } = useLogoPop();
  const drifters = useDrifters();
  const shimmer = useBarShimmer();
  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;

  const language = i18n.language;
  const hooks = useMemo(
    () => asLines(i18n.t('initial.hooks', { returnObjects: true }), FALLBACK_HOOKS),
    [i18n, language],
  );
  const phases = useMemo(
    () => asLines(i18n.t('initial.phases', { returnObjects: true }), FALLBACK_PHASES),
    [i18n, language],
  );
  const tapLabel = t('initial.tapForMusic', { defaultValue: FALLBACK_TAP });
  const line = useRotatingLine(hooks, 1650);

  useEffect(() => {
    if (!done || loop) {
      return undefined;
    }
    const id = setTimeout(() => onFinishedRef.current?.(), 360);
    return () => clearTimeout(id);
  }, [done, loop]);

  const percent = Math.round(progress * 100);
  const phase = phases[Math.min(phases.length - 1, Math.floor(progress * phases.length))] ?? phases[0];

  return (
    <Pressable style={styles.fill} onPress={unlock} accessibilityRole={blocked ? 'button' : undefined}>
      <LinearGradient
        colors={[colors.primarySoft, colors.bgWarm, colors.surfaceSoft]}
        locations={[0, 0.46, 1]}
        style={styles.fill}
      >
        {drifters.map((item) => (
          <Animated.Text
            key={`${item.spec.left}-${item.spec.glyph}`}
            style={[
              styles.floater,
              {
                left: item.spec.left,
                color: item.spec.color,
                fontSize: item.spec.size,
              },
              item.style,
            ]}
          >
            {item.spec.glyph}
          </Animated.Text>
        ))}

        <SafeAreaView style={styles.safe}>
          <View style={[styles.stack, landscape && styles.stackLandscape]}>
            <View style={styles.logoBlock}>
              <Animated.View style={[styles.orbit, spinStyle]} />
              <Animated.View style={[styles.glow, glowStyle]} />
              <Animated.View style={[styles.logoShadow, logoStyle]}>
                <LogoMark />
              </Animated.View>
            </View>

            <View style={styles.copy}>
              <Text style={styles.brand}>LOVE MATCH</Text>
              <Text style={styles.hundred}>100</Text>
              <View style={styles.hookSlot}>
                <Animated.Text style={[styles.hook, line.style]}>{line.text}</Animated.Text>
              </View>

              <Text style={styles.phase}>{phase}</Text>
              <View style={styles.percentPill}>
                <Text style={styles.percent}>{percent}%</Text>
              </View>
              <View style={styles.track}>
                <View style={[styles.bar, { width: `${percent}%` }]} />
                <Animated.View style={[styles.shimmer, shimmer]} />
              </View>
              <Animated.Text style={[styles.tap, blocked ? glowStyle : styles.tapHidden]}>
                {tapLabel}
              </Animated.Text>
            </View>
          </View>
        </SafeAreaView>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  safe: {
    flex: 1,
  },
  stack: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    gap: spacing.lg,
  },
  stackLandscape: {
    flexDirection: 'row',
    gap: spacing.xl,
  },
  logoBlock: {
    width: 210,
    height: 210,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbit: {
    position: 'absolute',
    width: 196,
    height: 196,
    borderRadius: 98,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.gold,
    opacity: 0.85,
  },
  glow: {
    position: 'absolute',
    width: 168,
    height: 168,
    borderRadius: 84,
    backgroundColor: colors.goldSoft,
  },
  logoShadow: {
    borderRadius: 74,
    ...shadow.card,
  },
  badge: {
    width: 148,
    height: 148,
    borderRadius: 74,
    backgroundColor: colors.bgWarm,
    borderWidth: 4,
    borderColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heart: {
    width: 78,
    height: 72,
    marginTop: 8,
  },
  lobeLeft: {
    position: 'absolute',
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.primary,
    left: 0,
    top: 0,
  },
  lobeRight: {
    position: 'absolute',
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.primaryDark,
    right: 0,
    top: 0,
  },
  heartPoint: {
    position: 'absolute',
    width: 46,
    height: 46,
    backgroundColor: colors.primary,
    left: 16,
    top: 18,
    transform: [{ rotate: '45deg' }],
  },
  spark: {
    position: 'absolute',
    top: 18,
    right: 16,
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sparkBar: {
    position: 'absolute',
    width: 16,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.gold,
  },
  sparkBarCross: {
    transform: [{ rotate: '90deg' }],
  },
  copy: {
    alignItems: 'center',
    maxWidth: 360,
    width: '100%',
  },
  brand: {
    ...typography.label,
    color: colors.lilacDeep,
    letterSpacing: 4,
    fontSize: 13,
  },
  hundred: {
    fontSize: 64,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: -1,
    lineHeight: 70,
    marginTop: -4,
  },
  hookSlot: {
    minHeight: 78,
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  hook: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
    textShadowColor: 'rgba(255,255,255,0.95)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 8,
  },
  phase: {
    ...typography.label,
    marginTop: spacing.md,
    textTransform: 'uppercase',
  },
  percentPill: {
    marginTop: spacing.sm,
    backgroundColor: colors.goldSoft,
    borderRadius: radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: colors.gold,
  },
  percent: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.lilacDeep,
    letterSpacing: 0.6,
  },
  track: {
    marginTop: spacing.sm,
    width: '100%',
    maxWidth: 280,
    height: 10,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  bar: {
    height: '100%',
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
  },
  shimmer: {
    position: 'absolute',
    top: 0,
    width: 54,
    height: '100%',
    backgroundColor: colors.goldSoft,
    opacity: 0.85,
  },
  tap: {
    marginTop: spacing.md,
    fontSize: 14,
    fontWeight: '700',
    color: colors.primaryDark,
    textAlign: 'center',
  },
  tapHidden: {
    opacity: 0,
  },
  floater: {
    position: 'absolute',
    bottom: 36,
    fontWeight: '700',
  },
});
