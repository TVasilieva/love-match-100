import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { LanguagePicker } from '../components/i18n/LanguagePicker';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Screen } from '../components/ui/Screen';
import { SwitchRow } from '../components/ui/SwitchRow';
import { TextField } from '../components/ui/TextField';
import { useAuth } from '../context/AuthContext';
import {
  ensureNotificationPermission,
  getRemindersEnabled,
  setRemindersEnabled,
} from '../notifications/fortuneReminders';
import { AppStackParamList } from '../navigation/types';
import { colors, spacing, typography } from '../theme';
import { HoverPress, isHovered } from '../theme/press';
import { validateDisplayName } from '../utils/validation';

type Props = NativeStackScreenProps<AppStackParamList, 'Profile'>;

export default function ProfileScreen({ navigation }: Props) {
  const { user, rename, logout } = useAuth();
  const { t } = useTranslation();
  const [name, setName] = useState(user?.name ?? '');
  const [saved, setSaved] = useState(false);
  const [reminders, setReminders] = useState(true);
  const [nameError, setNameError] = useState<string | undefined>();

  useEffect(() => {
    getRemindersEnabled().then(setReminders);
  }, []);

  const onSave = async () => {
    const result = validateDisplayName(name);
    setNameError(result.errors.name ? t(result.errors.name) : undefined);
    if (result.errors.name) {
      setSaved(false);
      return;
    }
    setName(result.name);
    try {
      await rename(result.name);
      setSaved(true);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'validation.name';
      setNameError(message.startsWith('validation.') ? t(message) : t('validation.name'));
      setSaved(false);
    }
  };

  const onReminders = async (value: boolean) => {
    if (value) {
      const granted = await ensureNotificationPermission();
      if (!granted) {
        return;
      }
    }
    setReminders(value);
    await setRemindersEnabled(value);
  };

  return (
    <Screen withHeader>
      <Text style={styles.title}>{t('profile.title')}</Text>
      <Text style={styles.email}>{user?.email}</Text>
      <Card>
        <TextField
          label={t('profile.displayName')}
          value={name}
          onChangeText={(value) => {
            setSaved(false);
            setNameError(undefined);
            setName(value);
          }}
          error={nameError}
        />
        <Button title={saved ? t('profile.saved') : t('profile.save')} onPress={onSave} />
      </Card>

      <Card style={styles.sectionCard}>
        <LanguagePicker variant="row" />
      </Card>

      <Card style={styles.sectionCard}>
        <SwitchRow
          label={t('profile.reminders')}
          hint={t('profile.remindersHint')}
          value={reminders}
          onValueChange={onReminders}
        />
        <Pressable
          onPress={() => navigation.navigate('MusicSettings')}
          style={(state: HoverPress) => [styles.settingsRow, isHovered(state) && styles.settingsRowHover]}
        >
          <Text style={styles.settingsLabel}>{t('profile.soundSettings')}</Text>
          <Text style={styles.settingsChevron}>›</Text>
        </Pressable>
        <Pressable
          onPress={() => navigation.navigate('PrivacyPolicy')}
          style={(state: HoverPress) => [styles.settingsRow, isHovered(state) && styles.settingsRowHover]}
        >
          <Text style={styles.settingsLabel}>{t('profile.privacy')}</Text>
          <Text style={styles.settingsChevron}>›</Text>
        </Pressable>
      </Card>

      <Card style={styles.sectionCard}>
        <Text style={styles.galleryDesc}>{t('profile.galleryDesc')}</Text>
        <Button
          title={t('profile.openGallery')}
          variant="secondary"
          onPress={() => navigation.navigate('Gallery')}
        />
      </Card>

      <Button title={t('profile.logout')} variant="danger" onPress={logout} style={styles.logoutBtn} />
      <Text style={styles.hint}>{t('profile.hint')}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    ...typography.title,
  },
  email: {
    ...typography.subtitle,
    marginBottom: spacing.lg,
    marginTop: 6,
  },
  sectionCard: {
    marginTop: spacing.md,
  },
  galleryDesc: {
    ...typography.body,
    marginBottom: 12,
  },
  logoutBtn: {
    marginTop: spacing.lg,
  },
  hint: {
    ...typography.subtitle,
    fontSize: 13,
    marginTop: spacing.md,
    color: colors.textMuted,
  },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
  },
  settingsRowHover: {
    opacity: 0.92,
  },
  settingsLabel: {
    ...typography.body,
    fontWeight: '600',
  },
  settingsChevron: {
    fontSize: 22,
    color: colors.lilacDeep,
    fontWeight: '600',
  },
});
