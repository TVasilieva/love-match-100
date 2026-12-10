import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors, radii, typography } from '../../theme';
import { HoverPress, isHovered } from '../../theme/press';

type Props = {
  onPress: () => void;
};

export function AuthBackButton({ onPress }: Props) {
  const { t } = useTranslation();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('auth.backGuest')}
      onPress={onPress}
      style={(state: HoverPress) => [styles.btn, isHovered(state) && styles.hover]}
    >
      <Text style={styles.chevron}>‹</Text>
      <Text style={styles.label}>{t('auth.backGuest')}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingVertical: 8,
    paddingRight: 10,
    paddingLeft: 4,
    borderRadius: radii.pill,
  },
  hover: {
    backgroundColor: colors.surfaceSoft,
  },
  chevron: {
    fontSize: 28,
    lineHeight: 30,
    color: colors.lilacDeep,
    fontWeight: '600',
    marginTop: -2,
  },
  label: {
    ...typography.label,
    fontSize: 13,
    color: colors.lilacDeep,
  },
});
