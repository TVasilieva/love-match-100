import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useMusicActions } from '../../context/MusicContext';
import { useWallet } from '../../context/WalletContext';
import { COIN_PACKS, COIN_SPEND_OFFERS, CoinSpendOffer } from '../../monetization/coins';
import { SwitchRow } from '../ui/SwitchRow';
import { IconCoin } from './CoinArt';
import { colors, radii, shadow, spacing, typography } from '../../theme';
import { HoverPress, isHovered } from '../../theme/press';
import { IconClose } from '../ui/Icons';
import { CoinPackArt } from './CoinArt';
import { CoinBalancePill } from './CoinBalancePill';
import { NotEnoughCoinsModal } from './NotEnoughCoinsModal';
import { PurchaseSuccess } from './PurchaseSuccess';

type Props = {
  visible: boolean;
  onClose: () => void;
};

type Receipt = {
  offer: CoinSpendOffer;
  spent: number;
  from: number;
  to: number;
};

export function CoinShopModal({ visible, onClose }: Props) {
  const { t } = useTranslation();
  const wallet = useWallet();
  const { playKeyClick, playMatchChime } = useMusicActions();
  const listRef = useRef<{ scrollTo: (options: { y: number; animated: boolean }) => void } | null>(
    null,
  );
  const buyOffset = useRef(0);
  const buying = useRef(false);
  const [shortfall, setShortfall] = useState<{ need: number; have: number } | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [shownCoins, setShownCoins] = useState(wallet.coins);

  useEffect(() => {
    if (!visible) {
      setShortfall(null);
      setReceipt(null);
      buying.current = false;
    }
  }, [visible]);

  useEffect(() => {
    if (receipt) {
      return;
    }
    setShownCoins(wallet.coins);
  }, [receipt, wallet.coins]);

  useEffect(() => {
    if (!receipt || wallet.unlimited) {
      return;
    }
    const start = receipt.from;
    const end = receipt.to;
    const started = Date.now();
    const duration = 640;
    let frame = 0;
    const tick = () => {
      const p = Math.min(1, (Date.now() - started) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setShownCoins(Math.round(start + (end - start) * eased));
      if (p < 1) {
        frame = requestAnimationFrame(tick);
      }
    };
    setShownCoins(start);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [receipt, wallet.unlimited]);

  const balanceLabel = wallet.unlimited ? t('coins.unlimitedMark') : String(shownCoins);

  const onBalancePress = () => {
    playKeyClick();
  };

  const scrollToPacks = () => {
    setShortfall(null);
    listRef.current?.scrollTo({ y: Math.max(0, buyOffset.current - 8), animated: true });
  };

  const buyOffer = async (offer: CoinSpendOffer) => {
    if (buying.current) {
      return;
    }
    playKeyClick();
    const have = wallet.coins;
    if (!wallet.unlimited && have < offer.cost) {
      setShortfall({ need: offer.cost, have });
      return;
    }
    buying.current = true;
    const ok = await wallet.purchaseOffer(offer);
    buying.current = false;
    if (!ok) {
      setShortfall({ need: offer.cost, have: wallet.coins });
      return;
    }
    playMatchChime();
    setReceipt({
      offer,
      spent: wallet.unlimited ? 0 : offer.cost,
      from: have,
      to: wallet.unlimited ? have : have - offer.cost,
    });
  };

  const spendSection = (
    <>
      <Text style={styles.sectionTitle}>{t('coins.spendSection')}</Text>
      {COIN_SPEND_OFFERS.map((offer) => (
        <Pressable
          key={offer.id}
          accessibilityRole="button"
          accessibilityLabel={t(offer.labelKey)}
          onPress={() => {
            void buyOffer(offer);
          }}
          style={(state: HoverPress) => [styles.spendCard, isHovered(state) && styles.packHover]}
        >
          <Text style={styles.spendTitle}>{t(offer.labelKey)}</Text>
          <View style={styles.spendCost}>
            <IconCoin size={18} />
            <Text style={styles.spendCostText}>{offer.cost}</Text>
          </View>
        </Pressable>
      ))}
    </>
  );

  const buySection = (
    <View
      onLayout={(event) => {
        buyOffset.current = event.nativeEvent.layout.y;
      }}
    >
      <Text style={styles.sectionTitle}>{t('coins.buyCoinsSection')}</Text>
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
              <View style={[styles.badge, highlight === 'best' && styles.badgeBest]}>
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
    </View>
  );

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" />
        <View style={styles.card}>
          <LinearGradient colors={['#FFF6E0', '#FFE8B8', colors.goldSoft]} style={styles.hero}>
            <View style={styles.heroTop}>
              <Text style={styles.title} numberOfLines={1}>
                {t('coins.shopTitle')}
              </Text>
              <CoinBalancePill label={balanceLabel} onPress={onBalancePress} />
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
            {wallet.devToggleVisible ? (
              <SwitchRow
                label={t('coins.devToggle')}
                value={wallet.devUnlimited}
                onValueChange={(value) => {
                  void wallet.setDevUnlimited(value);
                }}
              />
            ) : null}
          </LinearGradient>

          <ScrollView
            ref={(node) => {
              listRef.current = node as { scrollTo: (options: { y: number; animated: boolean }) => void } | null;
            }}
            style={styles.list}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
          >
            {spendSection}
            {buySection}
          </ScrollView>

          {receipt ? (
            <PurchaseSuccess
              offer={receipt.offer}
              spent={receipt.spent}
              balanceLabel={wallet.unlimited ? t('coins.unlimitedMark') : String(receipt.to)}
              bonusHints={wallet.bonusHints + wallet.readingHints}
              bonusAutos={wallet.bonusAutos + wallet.readingAutos}
              onClose={() => setReceipt(null)}
            />
          ) : null}
        </View>
      </View>
      <NotEnoughCoinsModal
        visible={Boolean(shortfall)}
        need={shortfall?.need ?? 0}
        have={shortfall?.have ?? 0}
        onBuy={scrollToPacks}
        onClose={() => setShortfall(null)}
      />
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
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  title: {
    ...typography.title,
    fontSize: 20,
    flex: 1,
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
    flexGrow: 1,
    flexShrink: 1,
  },
  listContent: {
    padding: spacing.md,
    gap: spacing.sm,
    paddingBottom: spacing.lg,
  },
  sectionTitle: {
    ...typography.label,
    marginTop: spacing.xs,
    marginBottom: 2,
  },
  spendCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: colors.border,
  },
  spendTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primaryDark,
    flex: 1,
    paddingRight: 8,
  },
  spendCost: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  spendCostText: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primaryDark,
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
    marginBottom: spacing.sm,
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
