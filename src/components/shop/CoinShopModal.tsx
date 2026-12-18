import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useMusic } from '../../context/MusicContext';
import { useWallet } from '../../context/WalletContext';
import { COIN_PACKS } from '../../monetization/coins';
import { colors, radii, shadow, spacing, typography } from '../../theme';
import { HoverPress, isHovered } from '../../theme/press';
import { IconClose } from '../ui/Icons';
import { CoinPackArt } from './CoinArt';
import { CoinBalancePill } from './CoinBalancePill';

type Props = {
  visible: boolean;
  onClose: () => void;
};

const TESTER_TAPS = 7;

export function CoinShopModal({ visible, onClose }: Props) {
  const { t } = useTranslation();
  const wallet = useWallet();
  const { playKeyClick } = useMusic();
  const tapsRef = useRef(0);
  const tapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!visible) {
      tapsRef.current = 0;
      if (tapTimerRef.current) {
        clearTimeout(tapTimerRef.current);
        tapTimerRef.current = null;
      }
    }
  }, [visible]);

  const balanceLabel = wallet.unlimited ? t('coins.unlimitedMark') : String(wallet.coins);

  const onBalancePress = () => {
    playKeyClick();
    if (!wallet.devToggleVisible) {
      return;
    }
    tapsRef.current += 1;
    if (tapTimerRef.current) {
      clearTimeout(tapTimerRef.current);
    }
    tapTimerRef.current = setTimeout(() => {
      tapsRef.current = 0;
    }, 1800);
    if (tapsRef.current < TESTER_TAPS) {
      return;
    }
    tapsRef.current = 0;
    const next = !wallet.devUnlimited;
    void wallet.setDevUnlimited(next);
    Alert.alert(
      t('coins.devToggle'),
      next ? t('coins.devToggleOn') : t('coins.devToggleOff'),
    );
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <LinearGradient colors={['#FFF6E0', '#FFE8B8', colors.goldSoft]} style={styles.hero}>
            <View style={styles.heroTop}>
              <Text style={styles.title}>{t('coins.shopTitle')}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('common.close')}
                onPress={() => {
                  playKeyClick();
                  onClose();
                }}
                hitSlop={10}
                style={(state: HoverPress) => [styles.closeHit, isHovered(state) && styles.closeHover]}
              >
                <IconClose size={22} color={colors.primaryDark} />
              </Pressable>
            </View>
            <CoinBalancePill label={balanceLabel} size="lg" onPress={onBalancePress} />
            <Text style={styles.spendNote}>{t('coins.spendNote')}</Text>
            {wallet.devToggleVisible ? (
              <Text style={styles.testerNote}>{t('coins.testerWhere')}</Text>
            ) : null}
          </LinearGradient>

          <ScrollView
            style={styles.list}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          >
            {COIN_PACKS.map((pack) => {
              const highlight = 'highlight' in pack ? pack.highlight : undefined;
              const badge =
                highlight === 'popular'
                  ? t('coins.packBadgePopular')
                  : highlight === 'best'
                    ? t('coins.packBadgeBest')
                    : null;
              return (
                <Pressable
                  key={pack.id}
                  accessibilityRole="button"
                  accessibilityLabel={t('coins.packA11y', { count: pack.coins, price: pack.price })}
                  onPress={() => {
                    playKeyClick();
                  }}
                  style={(state: HoverPress) => [
                    styles.packCard,
                    highlight === 'popular' && styles.packPopular,
                    highlight === 'best' && styles.packBest,
                    isHovered(state) && styles.packHover,
                  ]}
                >
                  {badge ? (
                    <View
                      style={[
                        styles.badge,
                        highlight === 'best' && styles.badgeBest,
                      ]}
                    >
                      <Text style={styles.badgeText}>{badge}</Text>
                    </View>
                  ) : null}
                  {'bonusCoins' in pack && pack.bonusCoins > 0 ? (
                    <View style={styles.bonusRibbon}>
                      <Text style={styles.bonusRibbonText}>
                        {t('coins.packBonusLine', {
                          base: pack.baseCoins,
                          bonus: pack.bonusCoins,
                        })}
                      </Text>
                    </View>
                  ) : null}
                  <CoinPackArt tier={pack.tier} size={76} style={styles.packArt} />
                  <View style={styles.packMeta}>
                    <Text style={styles.packCoins}>{pack.coins}</Text>
                    <Text style={styles.packCoinsLabel}>{t('coins.packCoinsLabel')}</Text>
                  </View>
                  <View style={styles.priceBtn}>
                    <Text style={styles.priceText}>{pack.price}</Text>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    maxHeight: '92%',
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    overflow: 'hidden',
    ...shadow.card,
  },
  hero: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    gap: spacing.md,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    ...typography.title,
    fontSize: 22,
  },
  spendNote: {
    ...typography.subtitle,
    fontSize: 13,
    lineHeight: 18,
    color: colors.primaryDark,
    textAlign: 'center',
  },
  testerNote: {
    ...typography.subtitle,
    fontSize: 13,
    lineHeight: 18,
    color: colors.primaryDark,
  },
  bonusRibbon: {
    position: 'absolute',
    top: -6,
    left: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.sm,
    backgroundColor: '#E8F8ED',
    borderWidth: 1,
    borderColor: '#7BC89A',
    zIndex: 2,
  },
  bonusRibbonText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#2D6B47',
    textTransform: 'uppercase',
  },
  closeHit: {
    width: 40,
    height: 40,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.55)',
  },
  closeHover: {
    backgroundColor: colors.surface,
  },
  list: {
    flexGrow: 0,
  },
  listContent: {
    padding: spacing.md,
    gap: spacing.sm,
    paddingBottom: spacing.lg,
  },
  packCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceSoft,
    borderWidth: 2,
    borderColor: colors.border,
    position: 'relative',
    overflow: 'visible',
  },
  packPopular: {
    borderColor: colors.gold,
    backgroundColor: '#FFF9EE',
  },
  packBest: {
    borderColor: colors.lilacDeep,
    backgroundColor: '#F6F0FF',
  },
  packHover: {
    transform: [{ scale: 1.01 }],
    borderColor: colors.primary,
  },
  badge: {
    position: 'absolute',
    top: -8,
    right: 12,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radii.pill,
    backgroundColor: colors.gold,
    zIndex: 2,
  },
  badgeBest: {
    backgroundColor: colors.lilacDeep,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.textOnPrimary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  packArt: {
    marginLeft: 2,
  },
  packMeta: {
    flex: 1,
    minWidth: 0,
  },
  packCoins: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.primaryDark,
    letterSpacing: -0.5,
  },
  packCoinsLabel: {
    ...typography.subtitle,
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
    marginTop: -2,
  },
  priceBtn: {
    minWidth: 72,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.card,
  },
  priceText: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textOnPrimary,
  },
});