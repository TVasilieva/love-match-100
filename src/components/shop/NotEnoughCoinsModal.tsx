import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors, radii, spacing, typography } from '../../theme';
import { Button } from '../ui/Button';
import { IconCoin } from './CoinArt';

type Props = {
  visible: boolean;
  need: number;
  have: number;
  onBuy: () => void;
  onClose: () => void;
};

export function NotEnoughCoinsModal({ visible, need, have, onBuy, onClose }: Props) {
  const { t } = useTranslation();
  const missing = Math.max(0, need - have);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" />
        <View style={styles.card}>
          <Text style={styles.title}>{t('coins.needMore')}</Text>
          <Text style={styles.body}>{t('coins.needMoreBody', { need, have })}</Text>
          <View style={styles.row}>
            <View style={styles.stat}>
              <Text style={styles.statLabel}>{t('coins.needMoreNeed')}</Text>
              <View style={styles.amount}>
                <IconCoin size={20} />
                <Text style={styles.statValue}>{need}</Text>
              </View>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statLabel}>{t('coins.needMoreHave')}</Text>
              <View style={styles.amount}>
                <IconCoin size={20} />
                <Text style={styles.statValue}>{have}</Text>
              </View>
            </View>
          </View>
          <View style={styles.missingRow}>
            <Text style={styles.missing}>{t('coins.needMoreMissing')}</Text>
            <IconCoin size={18} />
            <Text style={styles.missing}>{missing}</Text>
          </View>
          <Text style={styles.hint}>{t('coins.needMoreHint')}</Text>
          <Button title={t('coins.needMoreBuy')} onPress={onBuy} />
          <Button title={t('common.close')} variant="ghost" onPress={onClose} />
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
    maxWidth: 360,
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  title: {
    ...typography.title,
    fontSize: 22,
    textAlign: 'center',
  },
  body: {
    ...typography.body,
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  stat: {
    flex: 1,
    backgroundColor: colors.goldSoft,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: '#E8C878',
    paddingVertical: spacing.sm,
    alignItems: 'center',
    gap: 4,
  },
  statLabel: {
    ...typography.label,
    fontSize: 12,
  },
  amount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  missingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  missing: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primaryDark,
    textAlign: 'center',
  },
  hint: {
    ...typography.subtitle,
    fontSize: 14,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
});
