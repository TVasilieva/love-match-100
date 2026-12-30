import React, { useCallback, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { AskDisplayNameModal } from '../components/ui/AskDisplayNameModal';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { DisplayNameRow } from '../components/ui/DisplayNameRow';
import { Screen } from '../components/ui/Screen';
import { SwitchRow } from '../components/ui/SwitchRow';
import { useWallet } from '../context/WalletContext';
import { AppStackParamList } from '../navigation/types';
import {
  applyHomePreviewSeed,
  clearHomePreviewSeed,
  homePreviewSeedEnabled,
} from '../storage/devHomePreviewSeed';
import { getDisplayName, setDisplayName } from '../storage/displayName';
import { colors, spacing, typography } from '../theme';
import { appVersionFooter } from '../utils/appVersion';

type Props = NativeStackScreenProps<AppStackParamList, 'Profile'>;

export default function ProfileScreen({ navigation }: Props) {
  const { t, i18n } = useTranslation();
  const wallet = useWallet();
  const [name, setName] = useState('');
  const [editOpen, setEditOpen] = useState(false);

  useFocusEffect(
    useCallback(() => {
      getDisplayName().then(setName);
      setEditOpen(false);
    }, []),
  );

  return (
    <Screen withHeader>
      <Text style={styles.title}>{t('profile.title')}</Text>
      <Text style={styles.hint}>{t('profile.hint')}</Text>

      <Card style={styles.sectionCard}>
        <Text style={styles.fieldLabel}>{t('profile.displayName')}</Text>
        <DisplayNameRow
          name={name}
          placeholder={t('askName.placeholder')}
          onEdit={() => setEditOpen(true)}
        />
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

      {__DEV__ && homePreviewSeedEnabled() ? (
        <Card style={styles.sectionCard}>
          <Text style={styles.galleryDesc}>{t('profile.devSeedHomeDesc')}</Text>
          <Button
            title={t('profile.devSeedHomeButton')}
            variant="secondary"
            onPress={() => {
              void applyHomePreviewSeed(i18n.language);
            }}
          />
          <Button
            title={t('profile.devSeedHomeClear')}
            variant="secondary"
            style={styles.devSeedClear}
            onPress={() => {
              void clearHomePreviewSeed();
            }}
          />
        </Card>
      ) : null}

      <Text style={styles.versionFoot}>{appVersionFooter()}</Text>

      <AskDisplayNameModal
        variant="edit"
        visible={editOpen}
        initialName={name}
        onClose={() => setEditOpen(false)}
        onSave={async (nextName) => {
          await setDisplayName(nextName);
          setName(nextName);
        }}
      />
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
  fieldLabel: {
    ...typography.label,
    marginBottom: spacing.sm,
  },
  galleryDesc: {
    ...typography.body,
    marginBottom: 12,
  },
  devSeedClear: {
    marginTop: spacing.sm,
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