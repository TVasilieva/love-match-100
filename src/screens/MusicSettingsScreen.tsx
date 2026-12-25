import React, { useLayoutEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as DocumentPicker from 'expo-document-picker';
import { useTranslation } from 'react-i18next';
import { AppModal } from '../components/ui/AppModal';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Screen } from '../components/ui/Screen';
import { OffOnPillRow } from '../components/ui/OffOnPillRow';
import { VolumeSpeakerRow } from '../components/ui/VolumeSpeakerRow';
import { useMusic } from '../context/MusicContext';
import { AppStackParamList } from '../navigation/types';
import { colors, radii, spacing, typography } from '../theme';
import { HoverPress, isHovered } from '../theme/press';
import { validateCustomAudio } from '../utils/validation';

type Props = NativeStackScreenProps<AppStackParamList, 'MusicSettings'>;

type PickedFile = {
  uri: string;
  name: string;
  size?: number | null;
  mimeType?: string | null;
};

export default function MusicSettingsScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const music = useMusic();
  const [picked, setPicked] = useState<PickedFile | null>(null);
  const [addError, setAddError] = useState<string | undefined>();
  const [removeTrackId, setRemoveTrackId] = useState<string | null>(null);

  useLayoutEffect(() => {
    navigation.setOptions({ title: t('music.title') });
  }, [navigation, t]);

  const allTracks = [
    ...music.builtInTracks.map((track) => ({
      id: track.id,
      label: t(track.titleKey),
    })),
    ...music.customTracks.map((track) => ({
      id: track.id,
      label: track.title,
    })),
  ];

  const pickFromDevice = async () => {
    setAddError(undefined);
    const result = await DocumentPicker.getDocumentAsync({
      type: ['audio/*', 'audio/mpeg', 'audio/mp4', 'audio/x-m4a', 'audio/wav'],
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (result.canceled || !result.assets?.[0]) {
      return;
    }
    const asset = result.assets[0];
    setPicked({
      uri: asset.uri,
      name: asset.name || t('music.deviceTrack'),
      size: asset.size,
      mimeType: asset.mimeType,
    });
  };

  const onAddPicked = async () => {
    if (!picked) {
      return;
    }
    const check = validateCustomAudio({
      uri: picked.uri,
      title: picked.name,
      name: picked.name,
      size: picked.size,
      mimeType: picked.mimeType,
      currentCount: music.customTracks.length,
    });
    if (check.errors.audio) {
      setAddError(t(check.errors.audio));
      return;
    }
    setAddError(undefined);
    try {
      await music.addCustomTrack(check.uri, check.title);
      setPicked(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'music.addError';
      setAddError(
        message.startsWith('validation.') || message.startsWith('music.')
          ? t(message)
          : t('music.addError'),
      );
    }
  };

  return (
    <Screen withHeader>
      {music.needsUnlock ? (
        <Card style={styles.banner}>
          <Text style={styles.bannerText}>{t('music.tapToStartHint')}</Text>
          <Button title={t('music.tapToStart')} onPress={() => music.unlockAndPlay()} />
        </Card>
      ) : null}

      <Card>
        <VolumeSpeakerRow
          label={t('music.master')}
          volume={music.volume}
          restoreVolume={0.34}
          onChange={(value) => {
            void music.setVolume(value);
          }}
        />
        <VolumeSpeakerRow
          label={t('music.sfx')}
          volume={music.sfxVolume}
          restoreVolume={0.9}
          onChange={(value) => {
            void music.setSfxVolume(value);
          }}
          onPreview={(level) => music.playKeyClick(level)}
        />
        <OffOnPillRow
          label={t('music.haptics')}
          on={music.hapticsEnabled}
          onToggle={(next) => {
            void music.setHapticsEnabled(next);
          }}
        />
        {!music.audioAvailable ? (
          <Text style={styles.warn}>{t('music.unavailable')}</Text>
        ) : null}
      </Card>

      <Text style={styles.section}>{t('music.tracks')}</Text>
      <Card>
        {allTracks.map((track) => {
          const selected = music.trackId === track.id;
          return (
            <Pressable
              key={track.id}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => music.selectTrack(track.id)}
              style={(state: HoverPress) => [
                styles.radioRow,
                isHovered(state) && styles.radioHover,
                selected && styles.radioSelected,
              ]}
            >
              <View style={[styles.radioOuter, selected && styles.radioOuterOn]}>
                {selected ? <View style={styles.radioInner} /> : null}
              </View>
              <Text style={styles.radioLabel}>{track.label}</Text>
            </Pressable>
          );
        })}
      </Card>

      <Text style={styles.section}>{t('music.customTitle')}</Text>
      <Card>
        <Text style={styles.customHint}>{t('music.customHint')}</Text>
        <Button
          title={t('music.pickFile')}
          variant="secondary"
          onPress={pickFromDevice}
          style={styles.pickBtn}
        />
        {picked ? (
          <Text style={styles.pickedName} numberOfLines={2}>
            {picked.name}
          </Text>
        ) : null}
        {addError ? <Text style={styles.addError}>{addError}</Text> : null}
        <Button title={t('music.addTrack')} onPress={onAddPicked} disabled={!picked} />
        {music.customTracks.map((track) => (
          <View key={track.id} style={styles.customRow}>
            <Text style={styles.customTitle} numberOfLines={1}>
              {track.title}
            </Text>
            <Button
              title="×"
              variant="ghost"
              onPress={() => setRemoveTrackId(track.id)}
              style={styles.removeBtn}
            />
          </View>
        ))}
      </Card>
      {removeTrackId ? (
        <AppModal
          visible
          title={t('music.removeTrackTitle')}
          message={
            music.customTracks.find((tr) => tr.id === removeTrackId)?.title ?? ''
          }
          confirmText={t('music.remove')}
          onCancel={() => setRemoveTrackId(null)}
          onConfirm={() => {
            if (removeTrackId) {
              music.removeCustomTrack(removeTrackId);
            }
            setRemoveTrackId(null);
          }}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  customHint: {
    ...typography.subtitle,
  },
  banner: {
    marginBottom: spacing.md,
    backgroundColor: colors.goldSoft,
    gap: spacing.sm,
  },
  bannerText: {
    ...typography.body,
    color: colors.text,
  },
  warn: {
    ...typography.subtitle,
    color: colors.danger,
    marginBottom: spacing.sm,
  },
  addError: {
    ...typography.subtitle,
    color: colors.danger,
    marginBottom: spacing.sm,
  },
  section: {
    ...typography.label,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: radii.md,
  },
  radioHover: {
    backgroundColor: colors.surfaceSoft,
  },
  radioSelected: {
    backgroundColor: colors.primarySoft,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.lilacDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterOn: {
    borderColor: colors.primaryDark,
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.primary,
  },
  radioLabel: {
    ...typography.body,
    fontWeight: '600',
    flex: 1,
  },
  pickBtn: {
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  pickedName: {
    ...typography.subtitle,
    marginBottom: spacing.sm,
    color: colors.lilacDeep,
  },
  customRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
    gap: 8,
  },
  customTitle: {
    flex: 1,
    ...typography.body,
  },
  removeBtn: {
    minHeight: 40,
    width: 48,
    paddingHorizontal: 0,
  },
});
