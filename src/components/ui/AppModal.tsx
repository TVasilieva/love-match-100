import React, { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing, typography } from '../../theme';
import { Button } from './Button';

type Props = {
  visible: boolean;
  title: string;
  titleContent?: ReactNode;
  message: string;
  confirmText?: string;
  cancelText?: string;
  /** Smaller body and single-line action labels. */
  compact?: boolean;
  onConfirm: () => void;
  onCancel?: () => void;
};

export function AppModal({
  visible,
  title,
  titleContent,
  message,
  confirmText,
  cancelText,
  compact = false,
  onConfirm,
  onCancel,
}: Props) {
  const { t } = useTranslation();
  const yesLabel = confirmText ?? t('common.yes');
  const noLabel = cancelText ?? t('common.no');
  const dismiss = onCancel ?? onConfirm;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={dismiss}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={dismiss} accessibilityRole="button" />
        <View style={styles.card}>
          {titleContent ?? <Text style={styles.title}>{title}</Text>}
          <Text style={[styles.message, compact && styles.messageCompact]}>{message}</Text>
          <View style={styles.row}>
            {onCancel ? (
              <Button
                title={noLabel}
                variant="secondary"
                onPress={onCancel}
                style={styles.flex}
                compact={compact}
              />
            ) : null}
            <Button title={yesLabel} onPress={onConfirm} style={styles.flex} compact={compact} />
          </View>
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
    gap: spacing.md,
  },
  title: {
    ...typography.title,
  },
  message: {
    ...typography.subtitle,
    textAlign: 'left',
  },
  messageCompact: {
    fontSize: 14,
    lineHeight: 19,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  flex: {
    flex: 1,
  },
});
