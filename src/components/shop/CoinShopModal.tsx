import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useMusicActions } from '../../context/MusicContext';
import { useWallet } from '../../context/WalletContext';
import { useLandscape } from '../../hooks/useLandscape';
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
  const landscape = useLandscape();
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
    if (landscape) {
      return;
    }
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
    <View style={landscape ? styles.spendPane : undefined}>
      <Text style={[styles.sectionTitle, landscape && styles.sectionTitleLandscape]}>
        {t('coins.spendSection')}
      </Text>
      <View style={landscape ? styles.spendGridLandscape : styles.spendGridPortrait}>
        {COIN_SPEND_OFFERS.map((offer) => (
          <Pressable
            key={offer.id}
            accessibilityRole="button"
            accessibilityLabel={t(offer.labelKey)}
            onPress={() => {
              void buyOffer(offer);
            }}
            style={(state: HoverPress) => [
              styles.spendCard,
              landscape && styles.spendCardLandscape,
              isHovered(state) && styles.packHover,
            ]}
          >
            <Text
              style={[styles.spendTitle, landscape && styles.spendTitleLandscape]}
              numberOfLines={2}
            >
              {t(offer.labelKey)}
            </Text>
            <View style={[styles.spendCost, landscape && styles.spendCostLandscape]}>
              <IconCoin size={landscape ? 16 : 18} />
              <Text style={styles.spendCostText}>{offer.cost}</Text>
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  );

  const buySection = (
    <View
      style={landscape ? styles.buyPane : undefined}
      onLayout={(event) => {
        buyOffset.current = event.nativeEvent.layout.y;
      }}
    >
      <Text style={[styles.sectionTitle, landscape && styles.sectionTitleLandscape]}>
        {t('coins.buyCoinsSection')}
      </Text>
      <View style={landscape ? styles.packRowLandscape : undefined}>
        {COIN_PACKS.map((pack) => {
          const highlight = 'highlight' in pack ? pack.highlight : undefined;
          const badge =
            highlight === 'popular'
              ? t('coins.packBadgePopular')
              : highlight === 'best'
                ? t('coins.packBadgeBest')
                : null;
          const hasBonus = 'bonusCoins' in pack && pack.bonusCoins > 0;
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
                landscape && styles.packCardLandscape,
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
                    landscape && styles.badgeLandscape,
                  ]}
                >
                  <Text style={styles.badgeText}>{badge}</Text>
                </View>
              ) : null}
              {hasBonus && !landscape ? (
                <View style={styles.bonusRibbon}>
                  <Text style={styles.bonusRibbonText}>
                    {t('coins.packBonusLine', {
                      base: pack.baseCoins,
                      bonus: pack.bonusCoins,
                    })}
                  </Text>
                </View>
              ) : null}
              <View style={landscape ? styles.packBodyLandscape : styles.packBodyPortrait}>
                <CoinPackArt
                  tier={pack.tier}
                  size={landscape ? 62 : 76}
                  style={landscape ? styles.packArtLandscape : styles.packArt}
                />
                <View style={[styles.packMeta, landscape && styles.packMetaLandscape]}>
                  <Text style={[styles.packCoins, landscape && styles.packCoinsLandscape]}>
                    {pack.coins}
                  </Text>
                  {hasBonus && landscape ? (
                    <View style={styles.bonusChip}>
                      <Text style={styles.bonusRibbonText} numberOfLines={1}>
                        {t('coins.packBonusLine', {
                          base: pack.baseCoins,
                          bonus: pack.bonusCoins,
                        })}
                      </Text>
                    </View>
                  ) : (
                    <Text style={[styles.packCoinsLabel, landscape && styles.packCoinsLabelLandscape]}>
                      {t('coins.packCoinsLabel')}
                    </Text>
                  )}
                </View>
              </View>
              <View style={[styles.priceBtn, landscape && styles.priceBtnLandscape]}>
                <Text style={[styles.priceText, landscape && styles.priceTextLandscape]}>
                  {pack.price}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  const shopList = (
    <ScrollView
      ref={(node) => {
        listRef.current = node as { scrollTo: (options: { y: number; animated: boolean }) => void } | null;
      }}
      style={styles.list}
      contentContainerStyle={[styles.listContent, landscape && styles.listContentLandscape]}
      showsVerticalScrollIndicator={!landscape}
      nestedScrollEnabled
      keyboardShouldPersistTaps="handled"
    >
      {landscape ? (
        <View style={styles.landscapeSplit}>
          {spendSection}
          {buySection}
        </View>
      ) : (
        <>
          {spendSection}
          {buySection}
        </>
      )}
    </ScrollView>
  );

  const devToggle = wallet.devToggleVisible ? (
    <SwitchRow
      label={t('coins.devToggle')}
      value={wallet.devUnlimited}
      dense={landscape}
      style={landscape ? styles.devToggleLandscape : undefined}
      onValueChange={(value) => {
        void wallet.setDevUnlimited(value);
      }}
    />
  ) : null;

  const closeButton = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('common.close')}
      onPress={() => {
        playKeyClick();
        onClose();
      }}
      hitSlop={10}
      style={(state: HoverPress) => [
        styles.closeHit,
        landscape && styles.closeHitLandscape,
        isHovered(state) && styles.closeHover,
      ]}
    >
      <IconClose size={landscape ? 20 : 22} color={colors.primaryDark} />
    </Pressable>
  );

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.overlay, landscape && styles.overlayLandscape]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" />
        <View style={[styles.card, landscape && styles.cardLandscape]}>
          <LinearGradient
            colors={['#FFF6E0', '#FFE8B8', colors.goldSoft]}
            style={[styles.hero, landscape && styles.heroLandscape]}
          >
            <View style={styles.heroTop}>
              <Text style={[styles.title, landscape && styles.titleLandscape]} numberOfLines={1}>
                {t('coins.shopTitle')}
              </Text>
              <CoinBalancePill
                label={balanceLabel}
                onPress={onBalancePress}
                size={landscape ? 'sm' : 'md'}
              />
              {closeButton}
            </View>
            {devToggle}
          </LinearGradient>
          {shopList}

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
  overlayLandscape: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    height: '92%',
    maxHeight: '92%',
    minHeight: 0,
    flexDirection: 'column',
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    overflow: 'hidden',
    ...shadow.card,
  },
  cardLandscape: {
    maxWidth: 920,
    width: '96%',
    height: '94%',
    maxHeight: '94%',
  },
  hero: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
    flexShrink: 0,
  },
  heroLandscape: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
    gap: 2,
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
  titleLandscape: {
    fontSize: 18,
    lineHeight: 22,
  },
  devToggleLandscape: {
    width: 'auto',
    alignSelf: 'flex-start',
    maxWidth: '70%',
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
  bonusChip: {
    marginTop: 4,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.sm,
    backgroundColor: '#E8F8ED',
    borderWidth: 1,
    borderColor: '#7BC89A',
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
  closeHitLandscape: {
    width: 32,
    height: 32,
    flexShrink: 0,
  },
  closeHover: {
    backgroundColor: colors.surface,
  },
  list: {
    flex: 1,
    minHeight: 0,
  },
  listContent: {
    padding: spacing.md,
    gap: spacing.sm,
    paddingBottom: spacing.lg,
  },
  listContentLandscape: {
    flexGrow: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    gap: 0,
  },
  landscapeSplit: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: spacing.sm,
    minHeight: 248,
  },
  spendPane: {
    flex: 1,
    minWidth: 0,
    maxWidth: 320,
  },
  buyPane: {
    flex: 1.7,
    minWidth: 0,
  },
  sectionTitle: {
    ...typography.label,
    marginTop: spacing.xs,
    marginBottom: 2,
  },
  sectionTitleLandscape: {
    marginTop: 0,
    marginBottom: 6,
  },
  spendGridPortrait: {
    gap: spacing.sm,
  },
  spendGridLandscape: {
    flex: 1,
    gap: 8,
    justifyContent: 'space-between',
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
  spendCardLandscape: {
    flex: 1,
    width: '100%',
    minHeight: 48,
    paddingVertical: 8,
    paddingHorizontal: spacing.sm,
  },
  spendTitleLandscape: {
    fontSize: 13,
    lineHeight: 17,
    paddingRight: 8,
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
    flexShrink: 0,
  },
  spendCostLandscape: {
    backgroundColor: colors.goldSoft,
    borderWidth: 1,
    borderColor: colors.gold,
    borderRadius: radii.pill,
    paddingLeft: 4,
    paddingRight: 8,
    paddingVertical: 3,
  },
  spendCostText: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  packRowLandscape: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 8,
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
  packCardLandscape: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    minWidth: 0,
    marginBottom: 0,
    paddingTop: 18,
    paddingBottom: 8,
    paddingHorizontal: 8,
  },
  packBodyPortrait: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
    gap: spacing.sm,
  },
  packBodyLandscape: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    gap: 2,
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
  badgeLandscape: {
    top: 8,
    right: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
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
  packArtLandscape: {
    marginLeft: 0,
    marginTop: 4,
  },
  packMeta: {
    flex: 1,
    minWidth: 0,
  },
  packMetaLandscape: {
    flex: 0,
    alignItems: 'center',
    width: '100%',
  },
  packCoins: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.primaryDark,
    letterSpacing: -0.5,
  },
  packCoinsLandscape: {
    fontSize: 22,
    lineHeight: 26,
  },
  packCoinsLabel: {
    ...typography.subtitle,
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
    marginTop: -2,
  },
  packCoinsLabelLandscape: {
    fontSize: 12,
    marginTop: 0,
    textAlign: 'center',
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
  priceBtnLandscape: {
    alignSelf: 'stretch',
    minWidth: 0,
    paddingVertical: 9,
    paddingHorizontal: 8,
    marginTop: 4,
  },
  priceText: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textOnPrimary,
  },
  priceTextLandscape: {
    fontSize: 14,
  },
});
