import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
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
import { useLandscape } from '../hooks/useLandscape';
import { AppStackParamList } from '../navigation/types';
import { applyHomePreviewSeed, clearHomePreviewSeed } from '../storage/devHomePreviewSeed';
import { getDisplayName, setDisplayName } from '../storage/displayName';
import { colors, spacing, typography } from '../theme';
import { appVersionFooter } from '../utils/appVersion';

type Props = NativeStackScreenProps<AppStackParamList, 'Profile'>;

export default function ProfileScreen({ navigation }: Props) {
  const { t, i18n } = useTranslation();
  const wallet = useWallet();
  const landscape = useLandscape();
  const [name, setName] = useState('');
  const [editOpen, setEditOpen] = useState(false);

  useFocusEffect(
    useCallback(() => {
      getDisplayName().then(setName);
      setEditOpen(false);
    }, []),
  );

  const identityCard = (
    <Card style={landscape ? styles.sectionCardLandscape : styles.sectionCard}>
      <Text style={styles.fieldLabel}>{t('profile.displayName')}</Text>
      <DisplayNameRow
        name={name}
        placeholder={t('askName.placeholder')}
        onEdit={() => setEditOpen(true)}
      />
    </Card>
  );

  const toolsCards = (
    <>
      {wallet.devToggleVisible ? (
        <Card style={landscape ? styles.sectionCardLandscape : styles.sectionCard}>
          <SwitchRow
            label={t('coins.devToggle')}
            hint={t('coins.devToggleHint')}
            value={wallet.devUnlimited}
            onValueChange={(value) => {
              void wallet.setDevUnlimited(value);
            }}
            style={landscape ? styles.switchLandscape : undefined}
          />
        </Card>
      ) : null}

      {__DEV__ ? (
        <Card style={landscape ? styles.sectionCardLandscape : styles.sectionCard}>
          <Text style={styles.galleryDesc}>{t('profile.galleryDesc')}</Text>
          <Button
            title={t('profile.openGallery')}
            variant="secondary"
            compact={landscape}
            onPress={() => navigation.navigate('Gallery')}
            style={landscape ? styles.hugBtn : undefined}
          />
        </Card>
      ) : null}

      {__DEV__ ? (
        <Card style={landscape ? styles.sectionCardLandscape : styles.sectionCard}>
          <Text style={styles.galleryDesc}>{t('profile.devSeedHomeDesc')}</Text>
          <Button
            title={t('profile.devSeedHomeButton')}
            variant="secondary"
            compact={landscape}
            onPress={() => {
              void applyHomePreviewSeed(i18n.language);
            }}
            style={landscape ? styles.hugBtn : undefined}
          />
          <Button
            title={t('profile.devSeedHomeClear')}
            variant="secondary"
            compact={landscape}
            style={[styles.devSeedClear, landscape && styles.hugBtn]}
            onPress={() => {
              void clearHomePreviewSeed();
            }}
          />
        </Card>
      ) : null}
    </>
  );

  return (
    <Screen withHeader>
      {landscape ? (
        <View style={styles.headerLandscape}>
          <Text style={[styles.title, styles.titleLandscape]}>{t('profile.title')}</Text>
          <Text style={[styles.hint, styles.hintLandscape]}>{t('profile.hint')}</Text>
        </View>
      ) : (
        <>
          <Text style={styles.title}>{t('profile.title')}</Text>
          <Text style={styles.hint}>{t('profile.hint')}</Text>
        </>
      )}

      {landscape ? (
        <View style={styles.columnsLandscape}>
          <View style={styles.columnLandscape}>{identityCard}</View>
          <View style={styles.columnLandscape}>{toolsCards}</View>
        </View>
      ) : (
        <>
          {identityCard}
          {toolsCards}
        </>
      )}

      <Text style={[styles.versionFoot, landscape && styles.versionFootLandscape]}>
        {appVersionFooter()}
      </Text>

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
  titleLandscape: {
    fontSize: 22,
    lineHeight: 28,
    flexShrink: 0,
  },
  hint: {
    ...typography.subtitle,
    fontSize: 13,
    marginBottom: spacing.md,
    color: colors.textMuted,
  },
  hintLandscape: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
    marginBottom: 0,
  },
  headerLandscape: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    gap: spacing.sm,
    minWidth: 0,
    marginBottom: spacing.sm,
  },
  columnsLandscape: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    minWidth: 0,
  },
  columnLandscape: {
    flex: 1,
    minWidth: 0,
    gap: spacing.sm,
  },
  sectionCard: {
    marginTop: spacing.md,
  },
  sectionCardLandscape: {
    minWidth: 0,
    overflow: 'hidden',
  },
  fieldLabel: {
    ...typography.label,
    marginBottom: spacing.sm,
  },
  galleryDesc: {
    ...typography.body,
    marginBottom: 12,
  },
  hugBtn: {
    alignSelf: 'flex-start',
    paddingHorizontal: 18,
  },
  switchLandscape: {
    marginBottom: 0,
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
  versionFootLandscape: {
    paddingTop: spacing.md,
    marginBottom: 0,
  },
});
