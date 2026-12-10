import React, { useEffect, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors, radii, spacing, typography } from '../../theme';
import { validateDisplayName } from '../../utils/validation';
import { Button } from './Button';
import { TextField } from './TextField';

type Props = {
  visible: boolean;
  initialName?: string;
  onSave: (name: string) => Promise<void>;
};

export function AskDisplayNameModal({ visible, initialName = '', onSave }: Props) {
  const { t } = useTranslation();
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!visible) {
      return;
    }
    setName(initialName);
    setError(undefined);
    setBusy(false);
  }, [initialName, visible]);

  const submit = async () => {
    const result = validateDisplayName(name);
    setError(result.errors.name ? t(result.errors.name) : undefined);
    if (result.errors.name) {
      return;
    }
    setBusy(true);
    try {
      await onSave(result.name);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'validation.name';
      setError(message.startsWith('validation.') ? t(message) : t('validation.name'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>{t('askName.title')}</Text>
          <Text style={styles.message}>{t('askName.message')}</Text>
          <TextField
            label={t('askName.label')}
            value={name}
            onChangeText={(value) => {
              setError(undefined);
              setName(value);
            }}
            error={error}
            autoFocus
            autoCapitalize="words"
            returnKeyType="done"
            onSubmitEditing={() => {
              void submit();
            }}
          />
          <Button
            title={t('askName.save')}
            onPress={() => {
              void submit();
            }}
            disabled={busy}
          />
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
  },
  title: {
    ...typography.title,
  },
  message: {
    ...typography.subtitle,
    marginBottom: spacing.sm,
  },
});
