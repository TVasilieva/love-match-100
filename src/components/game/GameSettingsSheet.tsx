import React from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView, ScrollView } from 'react-native-gesture-handler';
import { useTranslation } from 'react-i18next';
import { AppLanguage, setAppLanguage, supportedLngs } from '../../i18n';
import { FlagIcon } from '../i18n/flags/FlagIcon';
import { useMusic } from '../../context/MusicContext';
import { useWallet } from '../../context/WalletContext';
import { colors, radii, spacing, typography } from '../../theme';
import { HoverPress, isHovered } from '../../theme/press';
import { IconClose } from '../ui/Icons';
import { OffOnPillRow } from '../ui/OffOnPillRow';
import { SwitchRow } from '../ui/SwitchRow';
import { VolumeSpeakerRow } from '../ui/VolumeSpeakerRow';

type Props = {
  visible: boolean;
  onClose: () => void;
};

export function GameSettingsSheet({ visible, onClose }: Props) {
  const { t, i18n } = useTranslation();
  const music = useMusic();
  const wallet = useWallet();
  const current = (supportedLngs.includes(i18n.language as AppLanguage)
    ? i18n.language
    : 'ru') as AppLanguage;

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <GestureHandlerRootView style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
        />
        <View style={styles.card}>
          <View style={styles.header}>
            <Text style={styles.title}>{t('game.settingsTitle')}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
              hitSlop={10}
              onPress={() => {
                music.playKeyClick();
                onClose();
              }}
              style={(state: HoverPress) => [styles.close, isHovered(state) && styles.closeHover]}
            >
              <IconClose size={20} color={colors.primaryDark} />
            </Pressable>
          </View>
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.body}
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled={Platform.OS === 'android'}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.langSection}>
              <Text style={styles.label}>{t('common.language')}</Text>
              <View style={styles.langs}>
                {supportedLngs.map((code) => {
                  const selected = code === current;
                  return (
                    <Pressable
                      key={code}
                      accessibilityRole="button"
                      accessibilityLabel={t(`languages.${code}`)}
                      accessibilityState={{ selected }}
                      onPress={() => {
                        music.playKeyClick();
                        void setAppLanguage(code);
                      }}
                      style={[styles.lang, selected && styles.langOn]}
                    >
                      <FlagIcon code={code} size={28} />
                      <Text style={[styles.langText, selected && styles.langTextOn]}>
                        {t(`languages.${code}`)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.soundSection}>
              <Text style={styles.sectionLabel}>{t('profile.soundSettings')}</Text>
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
                onPreview={(value) => music.playKeyClick(value)}
              />
              <OffOnPillRow
                label={t('music.haptics')}
                on={music.hapticsEnabled}
                onToggle={(next) => {
                  void music.setHapticsEnabled(next);
                }}
              />
            </View>

            {wallet.devToggleVisible ? (
              <View style={styles.tester}>
                <SwitchRow
                  label={t('coins.devToggle')}
                  hint={t('coins.testerWhere')}
                  value={wallet.devUnlimited}
                  onValueChange={(value) => {
                    void wallet.setDevUnlimited(value);
                  }}
                />
              </View>
            ) : null}
          </ScrollView>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  card: {
    maxHeight: '88%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    paddingBottom: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  title: {
    ...typography.title,
    fontSize: 20,
  },
  close: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeHover: {
    backgroundColor: colors.surfaceSoft,
  },
  scroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  body: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  langSection: {
    gap: spacing.sm,
  },
  soundSection: {
    marginTop: spacing.sm,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.sm,
  },
  label: {
    ...typography.label,
  },
  sectionLabel: {
    ...typography.label,
    marginBottom: spacing.xs,
  },
  langs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  lang: {
    width: '48%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  langOn: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  langText: {
    ...typography.body,
    fontSize: 14,
    flexShrink: 1,
  },
  langTextOn: {
    fontWeight: '700',
    color: colors.primaryDark,
  },
  tester: {
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
