import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { IconCoin } from '../shop/CoinArt';
import {
  IconBack,
  IconEye,
  IconHelp,
  IconHint,
  IconMore,
  IconRedo,
  IconSettings,
  IconUndo,
} from '../ui/Icons';
import { colors, radii, spacing, typography } from '../../theme';

type LegendItem = {
  key: string;
  icon: React.ReactNode;
  text: string;
};

function LegendRow({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <View style={styles.row}>
      <View style={styles.iconBox}>{icon}</View>
      <Text style={styles.rowText}>{text}</Text>
    </View>
  );
}

export function GameControlsCoach() {
  const { t } = useTranslation();
  const ink = colors.primaryDark;

  const top: LegendItem[] = [
    { key: 'back', icon: <IconBack size={18} color={ink} />, text: t('tutorial.ctrlBack') },
    { key: 'coins', icon: <IconCoin size={18} />, text: t('tutorial.ctrlCoins') },
    { key: 'eye', icon: <IconEye size={18} color={ink} />, text: t('tutorial.ctrlEye') },
    { key: 'help', icon: <IconHelp size={18} color={ink} />, text: t('tutorial.ctrlHelp') },
    { key: 'settings', icon: <IconSettings size={18} color={ink} />, text: t('tutorial.ctrlSettings') },
  ];

  const bottom: LegendItem[] = [
    { key: 'undo', icon: <IconUndo size={18} color={ink} />, text: t('tutorial.ctrlUndo') },
    { key: 'redo', icon: <IconRedo size={18} color={ink} />, text: t('tutorial.ctrlRedo') },
    { key: 'hint', icon: <IconHint size={18} color={ink} />, text: t('tutorial.ctrlHint') },
    { key: 'pairs', icon: <Text style={styles.autoMark}>{t('game.autoShort')}</Text>, text: t('tutorial.ctrlPairs') },
    { key: 'more', icon: <IconMore size={18} color={ink} />, text: t('tutorial.ctrlMore') },
  ];

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.section}>{t('tutorial.ctrlTop')}</Text>
      {top.map((item) => (
        <LegendRow key={item.key} icon={item.icon} text={item.text} />
      ))}
      <Text style={styles.section}>{t('tutorial.ctrlBottom')}</Text>
      {bottom.map((item) => (
        <LegendRow key={item.key} icon={item.icon} text={item.text} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    minHeight: 0,
  },
  content: {
    gap: 8,
    paddingBottom: spacing.sm,
  },
  section: {
    ...typography.label,
    marginTop: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  autoMark: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  rowText: {
    ...typography.body,
    flex: 1,
    fontSize: 15,
    lineHeight: 20,
  },
});
