import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { LanguagePicker } from '../components/i18n/LanguagePicker';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Screen } from '../components/ui/Screen';
import { SwitchRow } from '../components/ui/SwitchRow';
import { TextField } from '../components/ui/TextField';
import { useWallet } from '../context/WalletContext';
import { AppStackParamList } from '../navigation/types';
import { getDisplayName, setDisplayName } from '../storage/displayName';
import { colors, spacing, typography } from '../theme';
import { HoverPress, isHovered } from '../theme/press';
import { appVersionFooter } from '../utils/appVersion';
import { validateDisplayName } from '../utils/validation';

type Props = NativeStackScreenProps<AppStackParamList, 'Profile'>;

export default function ProfileScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const wallet = useWallet();
  const [name, setName] = useState('');
  const [saved, setSaved] = useState(false);
  const [nameError, setNameError] = useState<string | undefined>();

  useFocusEffect(
    useCallback(() => {
      getDisplayName().then(setName);
      setSaved(false);
      setNameError(undefined);
    }, []),
  );

  const onSave = async () => {
    if (!name.trim()) {
      setNameError(undefined);
      await setDisplayName('');
      setName('');
      setSaved(true);
      return;
    }
    const result = validateDisplayName(name);
    setNameError(result.errors.name ? t(result.errors.name) : undefined);
    if (result.errors.name) {
      setSaved(false);
      return;
    }
    await setDisplayName(result.name);
    setName(result.name);
    setSaved(true);
  };

  return (
    <Screen withHeader>
      <Text style={styles.title}>{t('profile.title')}</Text>
      <Text style={styles.hint}>{t('profile.hint')}</Text>

      <Card style={styles.sectionCard}>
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
        <Button title={saved ? t('profile.saved') : t('profile.save')} onPress={() => void onSave()} />
      </Card>

      <Card style={styles.sectionCard}>
        <LanguagePicker variant="row" />
      </Card>

      <Card style={styles.sectionCard}>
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

      {wallet.devToggleVisible ? (
        <Card style={styles.sectionCard}>
          <SwitchRow
            label={t('coins.devToggle')}
            hint={t('coins.devToggleHint')}
            value={wallet.devUnlimited}
            onValueChange={(value) => {
              void wallet.setDevUnlimited(value);
            }}
          />
        </Card>
      ) : null}

      {__DEV__ ? (
        <Card style={styles.sectionCard}>
          <Text style={styles.galleryDesc}>{t('profile.galleryDesc')}</Text>
          <Button
            title={t('profile.openGallery')}
            variant="secondary"
            onPress={() => navigation.navigate('Gallery')}
          />
        </Card>
      ) : null}

      <Text style={styles.versionFoot}>{appVersionFooter()}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    ...typography.title,
  },
  hint: {
    ...typography.subtitle,
    fontSize: 13,
    marginBottom: spacing.md,
    color: colors.textMuted,
  },
  sectionCard: {
    marginTop: spacing.md,
  },
  galleryDesc: {
    ...typography.body,
    marginBottom: 12,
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
  versionFoot: {
    marginTop: 'auto',
    paddingTop: spacing.xl,
    marginBottom: spacing.sm,
    textAlign: 'center',
    fontSize: 11,
    lineHeight: 14,
    color: colors.textMuted,
    opacity: 0.85,
  },
});
