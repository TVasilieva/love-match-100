import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useMusicActions } from '../../context/MusicContext';
import { colors, radii, spacing, typography } from '../../theme';

type Props = {
  label: string;
  hint?: string;
  on: boolean;
  onToggle: (next: boolean) => void;
};

export function OffOnPillRow({ label, hint, on, onToggle }: Props) {
  const { t } = useTranslation();
  const { playKeyClick } = useMusicActions();
  const [shown, setShown] = useState(on);

  useEffect(() => {
    setShown(on);
  }, [on]);

  const pick = (next: boolean) => {
    if (next === shown) {
      return;
    }
    setShown(next);
    playKeyClick();
    onToggle(next);
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <Text style={styles.label}>{label}</Text>
        <View style={styles.segment} accessibilityRole="radiogroup">
          <Pressable
            accessibilityRole="radio"
            accessibilityState={{ selected: !shown }}
            accessibilityLabel={`${label}: ${t('music.off')}`}
            onPress={() => pick(false)}
            style={[styles.segBtn, !shown && styles.segActiveOff]}
          >
            <Text style={[styles.segText, !shown && styles.segTextActiveOff]}>
              {t('music.off')}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="radio"
            accessibilityState={{ selected: shown }}
            accessibilityLabel={`${label}: ${t('music.on')}`}
            onPress={() => pick(true)}
            style={[styles.segBtn, shown && styles.segActiveOn]}
          >
            <Text style={[styles.segText, shown && styles.segTextActiveOn]}>
              {t('music.on')}
            </Text>
          </Pressable>
        </View>
      </View>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: spacing.md,
    width: '100%',
    gap: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  label: {
    ...typography.body,
    fontWeight: '700',
    flex: 1,
    minWidth: 0,
  },
  hint: {
    ...typography.subtitle,
    width: '100%',
  },
  segment: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 3,
  },
  segBtn: {
    minWidth: 56,
    height: 34,
    paddingHorizontal: 10,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segActiveOn: {
    backgroundColor: colors.primary,
  },
  segActiveOff: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textMuted,
  },
  segTextActiveOn: {
    color: colors.textOnPrimary,
  },
  segTextActiveOff: {
    color: colors.text,
  },
});
