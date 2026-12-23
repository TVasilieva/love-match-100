import React, { useEffect, useRef, useState } from 'react';
import { Keyboard, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors, radii, spacing, typography } from '../../theme';
import { normalizeName, validateDisplayName } from '../../utils/validation';
import { Button } from './Button';
import { TextField, TextInputHandle } from './TextField';

type Props = {
  visible: boolean;
  initialName?: string;
  variant?: 'welcome' | 'edit';
  onSave: (name: string) => Promise<void>;
  onClose?: () => void;
};

export function AskDisplayNameModal({
  visible,
  initialName = '',
  variant = 'welcome',
  onSave,
  onClose,
}: Props) {
  const { t } = useTranslation();
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const nameInputRef = useRef<TextInputHandle>(null);
  const isEdit = variant === 'edit';

  useEffect(() => {
    if (!visible) {
      return;
    }
    setName(initialName);
    setError(undefined);
    setBusy(false);
  }, [initialName, visible]);

  const releaseInputFocus = () => {
    nameInputRef.current?.blur();
    Keyboard.dismiss();
  };

  const close = () => {
    if (!isEdit) {
      releaseInputFocus();
      return;
    }
    releaseInputFocus();
    onClose?.();
  };

  const normalizedDraft = normalizeName(name);
  const normalizedInitial = normalizeName(initialName);
  const validation = validateDisplayName(name);
  const canSave =
    Object.keys(validation.errors).length === 0 && normalizedDraft !== normalizedInitial;

  const submit = async () => {
    const result = validateDisplayName(name);
    setError(result.errors.name ? t(result.errors.name) : undefined);
    if (result.errors.name) {
      return;
    }
    setBusy(true);
    try {
      await onSave(result.name);
      releaseInputFocus();
      if (isEdit) {
        onClose?.();
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'validation.name';
      setError(message.startsWith('validation.') ? t(message) : t('validation.name'));
    } finally {
      setBusy(false);
    }
  };

  const onBackdropPress = () => {
    releaseInputFocus();
    if (isEdit) {
      onClose?.();
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={close}
    >
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onBackdropPress}
          accessibilityRole="button"
          accessibilityLabel={isEdit ? t('common.cancel') : undefined}
        />
        <View style={styles.card}>
          <Pressable onPress={releaseInputFocus}>
            <Text style={isEdit ? styles.editTitle : styles.title}>
              {isEdit ? t('profile.editNameModalTitle') : t('askName.title')}
            </Text>
            {!isEdit ? <Text style={styles.message}>{t('askName.message')}</Text> : null}
          </Pressable>
          <TextField
            ref={nameInputRef}
            plainName
            label={isEdit ? undefined : t('askName.label')}
            placeholder={t('askName.inputPlaceholder')}
            compact
            value={name}
            onChangeText={(value) => {
              setError(undefined);
              setName(value);
            }}
            error={error}
            autoFocus
            autoCapitalize="words"
            returnKeyType="done"
            blurOnSubmit
            onSubmitEditing={() => {
              if (canSave) {
                void submit();
              } else {
                releaseInputFocus();
              }
            }}
          />
          <View style={styles.actions}>
            {isEdit ? (
              <Button
                title={t('common.cancel')}
                variant="secondary"
                onPress={close}
                disabled={busy}
                style={styles.actionBtn}
              />
            ) : null}
            <Button
              title={t('profile.save')}
              onPress={() => {
                void submit();
              }}
              disabled={busy || !canSave}
              style={isEdit ? styles.actionBtn : undefined}
            />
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
    gap: spacing.sm,
    zIndex: 1,
  },
  title: {
    ...typography.title,
  },
  editTitle: {
    ...typography.title,
    fontSize: 22,
    marginBottom: 4,
  },
  message: {
    ...typography.subtitle,
    marginBottom: spacing.sm,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'stretch',
    marginTop: spacing.xs,
  },
  actionBtn: {
    flex: 1,
  },
});