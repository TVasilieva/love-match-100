import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors, radii, spacing, typography } from '../../theme';
import { Button } from './Button';

export type AppChoice = {
  id: string;
  label: string;
  onPress: () => void;
  destructive?: boolean;
};

type Props = {
  visible: boolean;
  title?: string;
  message?: string;
  choices: AppChoice[];
  onClose: () => void;
};

export function AppChoiceSheet({ visible, title, message, choices, onClose }: Props) {
  const { t } = useTranslation();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" />
        <View style={styles.card}>
          {title ? <Text style={styles.title}>{title}</Text> : null}
          {message ? <Text style={styles.message}>{message}</Text> : null}
          <View style={styles.list}>
            {choices.map((choice) => (
              <Button
                key={choice.id}
                title={choice.label}
                variant={choice.destructive ? 'danger' : 'secondary'}
                onPress={() => {
                  onClose();
                  choice.onPress();
                }}
                style={styles.choiceBtn}
              />
            ))}
          </View>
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
    gap: spacing.md,
  },
  title: {
    ...typography.title,
    fontSize: 20,
    textAlign: 'center',
  },
  message: {
    ...typography.subtitle,
    textAlign: 'center',
  },
  list: {
    gap: 8,
  },
  choiceBtn: {
    width: '100%',
  },
});