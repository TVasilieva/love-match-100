import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useLandscape } from '../../hooks/useLandscape';
import { colors, typography } from '../../theme';
import { Button } from './Button';

type Props = {
  name: string;
  placeholder: string;
  onEdit: () => void;
};

export function DisplayNameRow({ name, placeholder, onEdit }: Props) {
  const { t } = useTranslation();
  const landscape = useLandscape();
  const showPlaceholder = !name.trim();
  const text = showPlaceholder ? placeholder : name;

  return (
    <View style={styles.block}>
      <Text
        key={showPlaceholder ? 'placeholder' : name}
        style={[styles.name, showPlaceholder ? styles.namePlaceholder : null]}
        numberOfLines={2}
        selectable={false}
        suppressHighlighting
        {...(Platform.OS === 'ios' ? { dataDetectorType: 'none' as const } : {})}
      >
        {text}
      </Text>
      <Button
        title={t('common.edit')}
        variant="secondary"
        compact
        onPress={onEdit}
        style={[styles.editBtn, landscape && styles.editBtnLandscape]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    gap: 12,
    alignItems: 'flex-start',
  },
  name: {
    ...typography.body,
    fontSize: 18,
    fontWeight: '700',
    lineHeight: 24,
    color: colors.text,
    textDecorationLine: 'none',
    width: '100%',
  },
  namePlaceholder: {
    color: colors.textMuted,
    fontWeight: '500',
  },
  editBtn: {
    alignSelf: 'stretch',
  },
  editBtnLandscape: {
    alignSelf: 'flex-start',
    paddingHorizontal: 18,
  },
});