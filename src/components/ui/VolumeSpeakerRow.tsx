import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useMusicActions } from '../../context/MusicContext';
import { colors, radii, spacing, typography } from '../../theme';
import { HoverPress, isHovered } from '../../theme/press';
import { IconSpeaker } from './Icons';
import { ScrollFriendlyVolumeSlider } from './ScrollFriendlyVolumeSlider';

type Props = {
  label: string;
  volume: number;
  onChange: (value: number) => void;
  onPreview?: (volume: number) => void;
  restoreVolume?: number;
};

export function VolumeSpeakerRow({
  label,
  volume,
  onChange,
  onPreview,
  restoreVolume = 0.7,
}: Props) {
  const { t } = useTranslation();
  const { playKeyClick } = useMusicActions();
  const lastVolume = useRef(volume > 0.001 ? volume : restoreVolume);
  const dragging = useRef(false);
  const [track, setTrack] = useState(volume);
  const muted = track <= 0.001;
  const pct = Math.round(track * 100);

  useEffect(() => {
    if (!dragging.current) {
      setTrack(volume);
    }
  }, [volume]);

  if (volume > 0.001) {
    lastVolume.current = volume;
  }

  const toggleMute = () => {
    if (muted) {
      const next = lastVolume.current || restoreVolume;
      setTrack(next);
      onChange(next);
      if (onPreview) {
        onPreview(next);
      } else {
        playKeyClick();
      }
    } else {
      playKeyClick();
      setTrack(0);
      onChange(0);
    }
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <View style={styles.texts}>
          <Text style={styles.label}>{label}</Text>
          <Text style={styles.hint}>{muted ? t('music.off') : `${pct}%`}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${muted ? t('music.on') : t('music.off')}`}
          accessibilityState={{ selected: !muted }}
          onPress={toggleMute}
          style={(state: HoverPress) => [
            styles.speakerHit,
            !muted && styles.speakerActive,
            isHovered(state) && styles.speakerHover,
          ]}
        >
          <IconSpeaker
            size={22}
            color={muted ? colors.textMuted : colors.primaryDark}
            muted={muted}
          />
        </Pressable>
      </View>

      <View style={styles.sliderBox}>
        <ScrollFriendlyVolumeSlider
          value={track}
          minimumValue={0}
          maximumValue={1}
          step={0.05}
          onSlidingStart={() => {
            dragging.current = true;
          }}
          onChange={(next) => {
            setTrack(next);
            onChange(next);
          }}
          onSlidingComplete={(next) => {
            dragging.current = false;
            setTrack(next);
            onChange(next);
            if (next > 0.001 && onPreview) {
              onPreview(next);
            }
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: spacing.md,
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  texts: { flex: 1, minWidth: 0, gap: 2 },
  label: {
    ...typography.body,
    fontWeight: '700',
  },
  hint: {
    ...typography.subtitle,
    fontSize: 13,
  },
  speakerHit: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: colors.border,
  },
  speakerActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  speakerHover: {
    backgroundColor: colors.primarySoft,
  },
  sliderBox: {
    marginTop: 6,
    paddingHorizontal: 2,
    minHeight: 40,
  },
});
