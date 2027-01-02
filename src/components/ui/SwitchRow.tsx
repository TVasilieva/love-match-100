import React from 'react';
import { StyleProp, StyleSheet, Switch, Text, View, ViewStyle } from 'react-native';
import { useMusicActions } from '../../context/MusicContext';
import { colors, spacing, typography } from '../../theme';

type Props = {
  label: string;
  hint?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  /** Tighter vertical spacing for toolbars and compact modals */
  dense?: boolean;
  style?: StyleProp<ViewStyle>;
};

const OFF_TRACK = '#D4C8D0';
const OFF_THUMB = '#FFFFFF';

export function SwitchRow({ label, hint, value, onValueChange, dense = false, style }: Props) {
  const { playKeyClick } = useMusicActions();

  return (
    <View style={[styles.wrap, dense && styles.wrapDense, style]}>
      <View style={styles.row}>
        <Text style={[styles.label, dense && styles.labelDense]} numberOfLines={dense ? 1 : undefined}>
          {label}
        </Text>
        <Switch
          value={value}
          onValueChange={(next) => {
            playKeyClick();
            onValueChange(next);
          }}
          // Clear binary states only: muted gray OFF, solid pink ON (never soft-pink “maybe”).
          trackColor={{ false: OFF_TRACK, true: colors.primary }}
          thumbColor={OFF_THUMB}
          ios_backgroundColor={OFF_TRACK}
        />
      </View>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: spacing.md,
    paddingVertical: 4,
    width: '100%',
    gap: 6,
  },
  wrapDense: {
    marginBottom: 0,
    paddingVertical: 0,
    gap: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    width: '100%',
  },
  label: {
    ...typography.body,
    fontWeight: '700',
    flex: 1,
    flexShrink: 1,
    minWidth: 0,
    paddingRight: spacing.sm,
  },
  labelDense: {
    fontSize: 13,
    lineHeight: 17,
  },
  hint: {
    ...typography.subtitle,
    width: '100%',
  },
});
