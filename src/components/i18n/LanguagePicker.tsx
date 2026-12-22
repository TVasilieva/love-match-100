import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppLanguage, setAppLanguage, supportedLngs } from '../../i18n';
import { langShort } from '../../i18n/langCodes';
import { useMusicActions } from '../../context/MusicContext';
import { colors, radii, spacing, typography } from '../../theme';
import { HoverPress, isHovered } from '../../theme/press';
import { HeaderIconButton } from '../ui/HeaderIconButton';
import { FlagIcon } from './flags/FlagIcon';

type Props = {
  /** compact = header chip (flag + code); row = menu/profile row */
  variant?: 'compact' | 'row';
};

export function LanguagePicker({ variant = 'compact' }: Props) {
  const { t, i18n } = useTranslation();
  const { playKeyClick } = useMusicActions();
  const [open, setOpen] = useState(false);
  const current = (supportedLngs.includes(i18n.language as AppLanguage)
    ? i18n.language
    : 'ru') as AppLanguage;

  const pick = async (code: AppLanguage) => {
    playKeyClick();
    await setAppLanguage(code);
    setOpen(false);
  };

  const trigger =
    variant === 'row' ? (
      <Pressable
        onPress={() => {
          playKeyClick();
          setOpen(true);
        }}
        style={(state: HoverPress) => [styles.row, isHovered(state) && styles.rowHover]}
      >
        <Text style={styles.rowLabel}>{t('common.language')}</Text>
        <View style={styles.rowValueWrap}>
          <FlagIcon code={current} size={20} />
          <Text style={styles.rowValue}>{langShort[current]} ›</Text>
        </View>
      </Pressable>
    ) : (
      <HeaderIconButton
        accessibilityLabel={t('common.chooseLanguage')}
        onPress={() => setOpen(true)}
        label={langShort[current]}
      >
        <FlagIcon code={current} size={16} />
      </HeaderIconButton>
    );

  return (
    <>
      {trigger}
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.backdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setOpen(false)}
            accessibilityRole="button"
          />
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>{t('common.chooseLanguage')}</Text>
            {supportedLngs.map((code) => (
              <Pressable
                key={code}
                onPress={() => pick(code)}
                style={(state: HoverPress) => [
                  styles.option,
                  current === code && styles.optionActive,
                  isHovered(state) && styles.optionHover,
                ]}
              >
                <View style={styles.optionLeft}>
                  <FlagIcon code={code} size={26} />
                  <View>
                    <Text style={[styles.optionText, current === code && styles.optionTextActive]}>
                      {t(`languages.${code}`)}
                    </Text>
                    <Text style={styles.optionCode}>{langShort[code]}</Text>
                  </View>
                </View>
                {current === code ? <Text style={styles.check}>✓</Text> : null}
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flex: 1,
  },
  rowHover: {
    opacity: 0.9,
  },
  rowLabel: {
    ...typography.body,
    fontWeight: '600',
  },
  rowValueWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rowValue: {
    ...typography.subtitle,
    color: colors.lilacDeep,
    fontWeight: '700',
    fontSize: 13,
  },
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.lg,
    maxWidth: 400,
    width: '100%',
    alignSelf: 'center',
  },
  sheetTitle: {
    ...typography.title,
    marginBottom: spacing.md,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: radii.md,
    marginBottom: 4,
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  optionActive: {
    backgroundColor: colors.primarySoft,
  },
  optionHover: {
    backgroundColor: colors.surfaceSoft,
  },
  optionText: {
    ...typography.body,
    fontSize: 17,
  },
  optionTextActive: {
    fontWeight: '700',
    color: colors.primaryDark,
  },
  optionCode: {
    ...typography.label,
    fontSize: 11,
    marginTop: 2,
  },
  check: {
    fontSize: 18,
    color: colors.primaryDark,
    fontWeight: '700',
  },
});
