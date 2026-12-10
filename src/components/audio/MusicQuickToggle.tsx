import React, { useRef } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useMusic } from '../../context/MusicContext';
import { IconSpeaker } from '../ui/Icons';
import { colors, radii } from '../../theme';
import { HoverPress, isHovered } from '../../theme/press';
import { DEFAULT_VOLUME } from '../../audio/tracks';

type Props = {
  onOpenSettings?: () => void;
};

export function MusicQuickToggle({ onOpenSettings }: Props) {
  const { t } = useTranslation();
  const { enabled, volume, needsUnlock, setVolume, unlockAndPlay } = useMusic();
  const lastVolume = useRef(volume > 0.001 ? volume : DEFAULT_VOLUME);

  if (volume > 0.001) {
    lastVolume.current = volume;
  }

  const onPress = async () => {
    if (needsUnlock) {
      await unlockAndPlay();
      return;
    }
    if (enabled) {
      await setVolume(0);
    } else {
      await setVolume(lastVolume.current || DEFAULT_VOLUME);
    }
  };

  const label = needsUnlock ? t('music.tapToStart') : enabled ? t('music.on') : t('music.off');

  return (
    <Pressable
      onPress={onPress}
      onLongPress={() => onOpenSettings?.()}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={(state: HoverPress) => [styles.chip, isHovered(state) && styles.chipHover]}
    >
      <IconSpeaker size={20} color={colors.primaryDark} muted={!enabled && !needsUnlock} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    width: 40,
    height: 40,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipHover: {
    backgroundColor: colors.surfaceSoft,
  },
});
