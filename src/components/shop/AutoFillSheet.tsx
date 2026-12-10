import React from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { COST_ALL } from '../../monetization/coins';
import { colors, radii, spacing, typography } from '../../theme';
import { Button } from '../ui/Button';
import { CoinPackArt, IconCoin } from './CoinArt';

type Props = {
  visible: boolean;
  coins: number;
  unlimited: boolean;
  onAll: () => void;
  onNeedCoins: () => void;
  onClose: () => void;
};

export function AutoFillSheet({
  visible,
  coins,
  unlimited,
  onAll,
  onNeedCoins,
  onClose,
}: Props) {
  const { t } = useTranslation();
  const affordable = unlimited || coins >= COST_ALL;
  const title = affordable ? t('coins.allCost') : t('coins.needMore');

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>{t('coins.autoTitle')}</Text>
          <View style={styles.hero}>
            <CoinPackArt tier="pile" size={64} />
            <View style={styles.costRow}>
              <IconCoin size={22} />
              <Text style={styles.costAmount}>{COST_ALL}</Text>
            </View>
          </View>
          <Button
            title={title}
            onPress={affordable ? onAll : onNeedCoins}
            variant={affordable ? 'primary' : 'secondary'}
          />
          <Button title={t('common.cancel')} variant="ghost" onPress={onClose} />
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
    padding: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.lg,
    gap: spacing.sm,
    alignItems: 'stretch',
  },
  title: {
    ...typography.title,
    textAlign: 'center',
  },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.xs,
  },
  costRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.goldSoft,
    borderWidth: 1,
    borderColor: '#E8C878',
  },
  costAmount: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.primaryDark,
  },
});