import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Svg, { Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { CoinSpendOffer } from '../../monetization/coins';
import { colors, radii, shadow, spacing } from '../../theme';
import { Button } from '../ui/Button';
import { IconHint } from '../ui/Icons';
import { IconCoin } from './CoinArt';

type Props = {
  offer: CoinSpendOffer;
  spent: number;
  balanceLabel: string;
  bonusHints?: number;
  bonusAutos?: number;
  onClose: () => void;
};

const RAYS_SIZE = 300;
const RAY_COUNT = 14;

const SPARKLES: { x: number; y: number; size: number; glyph: string; color: string; delay: number }[] = [
  { x: -96, y: -44, size: 18, glyph: '✦', color: colors.gold, delay: 0 },
  { x: 92, y: -52, size: 14, glyph: '♥', color: colors.primary, delay: 180 },
  { x: -70, y: 40, size: 13, glyph: '♥', color: colors.primary, delay: 360 },
  { x: 104, y: 30, size: 20, glyph: '✦', color: colors.gold, delay: 90 },
  { x: -40, y: -66, size: 11, glyph: '✦', color: colors.lilac, delay: 520 },
  { x: 48, y: 58, size: 12, glyph: '✦', color: colors.lilac, delay: 260 },
  { x: 132, y: -8, size: 10, glyph: '♥', color: colors.primarySoft, delay: 640 },
  { x: -128, y: 6, size: 12, glyph: '✦', color: colors.gold, delay: 440 },
];

function IconBolt({ size = 24, color = '#fff' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M13.2 2.5L5 13.4h6l-1 8.1 8.2-10.9h-6l1-8.1z"
        fill={`${color}33`}
        stroke={color}
        strokeWidth={2.2}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function SunRays() {
  const c = RAYS_SIZE / 2;
  const d = useMemo(() => {
    const half = Math.PI / RAY_COUNT / 2.2;
    let path = '';
    for (let i = 0; i < RAY_COUNT; i += 1) {
      const a = (i * 2 * Math.PI) / RAY_COUNT;
      const x0 = c + Math.cos(a - half) * c;
      const y0 = c + Math.sin(a - half) * c;
      const x1 = c + Math.cos(a + half) * c;
      const y1 = c + Math.sin(a + half) * c;
      path += `M${c} ${c}L${x0.toFixed(1)} ${y0.toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}Z`;
    }
    return path;
  }, [c]);
  return (
    <Svg width={RAYS_SIZE} height={RAYS_SIZE}>
      <Defs>
        <RadialGradient id="rayFade" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#FFD27A" stopOpacity="0.9" />
          <Stop offset="0.55" stopColor="#FFC56B" stopOpacity="0.35" />
          <Stop offset="1" stopColor="#FFC56B" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Path d={d} fill="url(#rayFade)" />
    </Svg>
  );
}

function Sparkle({ x, y, size, glyph, color, delay }: (typeof SPARKLES)[number]) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(v, {
          toValue: 1,
          duration: 700,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(v, {
          toValue: 0,
          duration: 900,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [delay, v]);
  return (
    <Animated.Text
      style={[
        styles.sparkle,
        {
          fontSize: size,
          color,
          opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.15, 1] }),
          transform: [
            { translateX: x },
            { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [y + 6, y - 6] }) },
            { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.15] }) },
          ],
        },
      ]}
    >
      {glyph}
    </Animated.Text>
  );
}

function useCountUp(target: number, delay: number) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    let raf = 0;
    const duration = 650;
    const timer = setTimeout(() => {
      const start = Date.now();
      const tick = () => {
        const p = Math.min(1, (Date.now() - start) / duration);
        const eased = 1 - (1 - p) ** 3;
        setValue(Math.round(target * eased));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      tick();
    }, delay);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [delay, target]);
  return value;
}

function GainTile({
  amount,
  label,
  total,
  icon,
  index,
}: {
  amount: number;
  label: string;
  total: string | null;
  icon: React.ReactNode;
  index: number;
}) {
  const delay = 260 + index * 140;
  const shown = useCountUp(amount, delay);
  const pop = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.delay(delay),
      Animated.spring(pop, { toValue: 1, friction: 5, tension: 110, useNativeDriver: true }),
    ]).start();
  }, [delay, pop]);
  return (
    <Animated.View
      style={[
        styles.tile,
        {
          opacity: pop.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }),
          transform: [
            { scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) },
          ],
        },
      ]}
    >
      <LinearGradient
        colors={[colors.primary, colors.primaryDark]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.tileIcon}
      >
        {icon}
      </LinearGradient>
      <Text style={styles.tileAmount}>+{shown}</Text>
      <Text style={styles.tileLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
        {label}
      </Text>
      {total ? (
        <View style={styles.tileTotal}>
          <Text style={styles.tileTotalText} numberOfLines={1}>
            {total}
          </Text>
        </View>
      ) : null}
    </Animated.View>
  );
}

export function PurchaseSuccess({
  offer,
  spent,
  balanceLabel,
  bonusHints = 0,
  bonusAutos = 0,
  onClose,
}: Props) {
  const { t } = useTranslation();
  const pop = useRef(new Animated.Value(0.8)).current;
  const fade = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const hero = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, {
        toValue: 1,
        duration: 200,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.spring(pop, { toValue: 1, friction: 6, tension: 90, useNativeDriver: true }),
      Animated.sequence([
        Animated.delay(80),
        Animated.spring(hero, { toValue: 1, friction: 4, tension: 70, useNativeDriver: true }),
      ]),
    ]).start();
    const spinLoop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 16000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    spinLoop.start();
    pulseLoop.start();
    return () => {
      spinLoop.stop();
      pulseLoop.stop();
    };
  }, [fade, hero, pop, pulse, spin]);

  const hasHints = offer.hints > 0;
  const hasAutos = offer.autos > 0;
  const tiles: { key: string; amount: number; label: string; total: string | null; icon: React.ReactNode }[] = [];
  if (hasHints) {
    tiles.push({
      key: 'hints',
      amount: offer.hints,
      label: t('coins.gainHintsLabel'),
      total: bonusHints > 0 ? t('coins.stockTotal', { count: bonusHints }) : null,
      icon: <IconHint size={24} color="#FFFFFF" strokeWidth={2.2} />,
    });
  }
  if (hasAutos) {
    tiles.push({
      key: 'autos',
      amount: offer.autos,
      label: t('coins.gainAutosLabel'),
      total: bonusAutos > 0 ? t('coins.stockTotal', { count: bonusAutos }) : null,
      icon: <IconBolt size={24} />,
    });
  }

  return (
    <Animated.View style={[styles.overlay, { opacity: fade }]}>
      <Animated.View style={[styles.card, { transform: [{ scale: pop }] }]}>
        <LinearGradient
          colors={['#FFFBF0', '#FFEBC2', '#FFD9E6']}
          locations={[0, 0.45, 1]}
          style={StyleSheet.absoluteFill}
        />

        <View style={styles.stage}>
          <Animated.View
            style={[
              styles.rays,
              {
                transform: [
                  { rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) },
                ],
              },
            ]}
          >
            <SunRays />
          </Animated.View>
          <Animated.View
            style={[
              styles.glow,
              {
                opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0.85] }),
                transform: [
                  { scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.12] }) },
                ],
              },
            ]}
          />
          {SPARKLES.map((s, i) => (
            <Sparkle key={i} {...s} />
          ))}
          <Animated.View
            style={{
              transform: [
                { scale: hero.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) },
                { rotate: hero.interpolate({ inputRange: [0, 1], outputRange: ['-25deg', '0deg'] }) },
              ],
            }}
          >
            <LinearGradient
              colors={['#FFE29A', colors.gold, '#D99A45']}
              start={{ x: 0.2, y: 0 }}
              end={{ x: 0.8, y: 1 }}
              style={styles.hero}
            >
              {hasHints ? (
                <IconHint size={54} color="#FFFFFF" strokeWidth={2.2} />
              ) : (
                <IconBolt size={56} />
              )}
            </LinearGradient>
            {hasHints && hasAutos ? (
              <LinearGradient
                colors={[colors.primary, colors.primaryDark]}
                style={styles.heroBadge}
              >
                <IconBolt size={22} />
              </LinearGradient>
            ) : null}
          </Animated.View>
        </View>

        <View style={styles.body}>
          <Text style={styles.title}>{t('coins.boughtTitle')}</Text>
          <Text style={styles.sub}>{t('coins.boughtSub')}</Text>

          <View style={styles.tiles}>
            {tiles.map(({ key, ...tile }, i) => (
              <GainTile key={key} index={i} {...tile} />
            ))}
          </View>

          <View style={styles.receipt}>
            <IconCoin size={16} />
            <Text style={styles.receiptText} numberOfLines={1}>
              {spent > 0 ? t('coins.boughtSpent', { count: spent }) : t('coins.boughtFree')}
              {'  ·  '}
              {t('coins.boughtLeft', { count: balanceLabel })}
            </Text>
          </View>

          <Button title={t('coins.boughtOk')} variant="gold" onPress={onClose} style={styles.cta} />
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(48, 26, 44, 0.62)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
    zIndex: 5,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    borderRadius: radii.xl,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#FFF4DA',
    ...shadow.soft,
  },
  stage: {
    height: 168,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rays: {
    position: 'absolute',
    width: RAYS_SIZE,
    height: RAYS_SIZE,
  },
  glow: {
    position: 'absolute',
    width: 132,
    height: 132,
    borderRadius: 66,
    backgroundColor: '#FFF3C4',
  },
  sparkle: {
    position: 'absolute',
    fontWeight: '900',
  },
  hero: {
    width: 104,
    height: 104,
    borderRadius: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: '#FFFFFF',
    ...shadow.soft,
  },
  heroBadge: {
    position: 'absolute',
    right: -6,
    bottom: -2,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  body: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    alignItems: 'center',
    gap: 6,
  },
  title: {
    fontSize: 26,
    fontWeight: '900',
    color: colors.primaryDark,
    textAlign: 'center',
  },
  sub: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
    textAlign: 'center',
    opacity: 0.8,
  },
  tiles: {
    flexDirection: 'row',
    gap: 10,
    alignSelf: 'stretch',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  tile: {
    flex: 1,
    maxWidth: 150,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: '#F6D58F',
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 2,
  },
  tileIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  tileAmount: {
    fontSize: 34,
    lineHeight: 38,
    fontWeight: '900',
    color: colors.primaryDark,
  },
  tileLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  tileTotal: {
    marginTop: 6,
    backgroundColor: colors.goldSoft,
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  tileTotalText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#9A6A1F',
  },
  receipt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.sm,
  },
  receiptText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
  },
  cta: {
    alignSelf: 'stretch',
    marginTop: spacing.sm,
  },
});
