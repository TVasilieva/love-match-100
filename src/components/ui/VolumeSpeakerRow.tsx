import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Slider from '@react-native-community/slider';
import { useTranslation } from 'react-i18next';
import { useMusic } from '../../context/MusicContext';
import { colors, radii, spacing, typography } from '../../theme';
import { HoverPress, isHovered } from '../../theme/press';
import { IconSpeaker } from './Icons';

type Props = {
  label: string;
  volume: number;
  onChange: (value: number) => void;
  onPreview?: (volume: number) => void;
};

export function VolumeSpeakerRow({ label, volume, onChange, onPreview }: Props) {
  const { t } = useTranslation();
  const { playKeyClick } = useMusic();
  const [open, setOpen] = useState(false);
  const muted = volume <= 0.001;
  const pct = Math.round(volume * 100);

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <View style={styles.texts}>
          <Text style={styles.label}>{label}</Text>
          <Text style={styles.hint}>
            {muted ? t('music.off') : `${pct}%`}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          onPress={() => {
            playKeyClick();
            setOpen((value) => !value);
            if (!open && onPreview && !muted) {
              onPreview(volume);
            }
          }}
          style={(state: HoverPress) => [styles.speakerHit, isHovered(state) && styles.speakerHover]}
        >
          <IconSpeaker size={22} color={colors.primaryDark} muted={muted} />
        </Pressable>
      </View>

      {open ? (
        <View style={styles.sliderBox}>
          <Slider
            style={styles.slider}
            minimumValue={0}
            maximumValue={1}
            step={0.05}
            value={volume}
            onValueChange={onChange}
            onSlidingComplete={(value) => {
              onChange(value);
              if (value > 0.001 && onPreview) {
                onPreview(value);
              }
            }}
            minimumTrackTintColor={colors.primary}
            maximumTrackTintColor={colors.border}
            thumbTintColor={colors.primary}
          />
        </View>
      ) : null}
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
    gap: spacing.md,
  },
  texts: { flex: 1, minWidth: 0, gap: 2 },
  label: {
    ...typography.body,
    fontWeight: '600',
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
  speakerHover: {
    backgroundColor: colors.primarySoft,
  },
  sliderBox: {
    marginTop: 8,
    paddingHorizontal: 2,
  },
  slider: {
    width: '100%',
    height: 40,
  },
});
