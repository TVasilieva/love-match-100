import React from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { ageYearsWord } from '../../i18n/ageYears';
import { fortuneMeaning } from '../../i18n/fortuneCopy';
import { useLandscape } from '../../hooks/useLandscape';
import { FortuneRecord } from '../../storage/types';
import { colors, radii, shadow, spacing, typography } from '../../theme';
import { formatStoredDate, formatStoredDateTime } from '../../utils/deviceDateTime';
import { Button } from '../ui/Button';
import { MaskedName } from '../ui/MaskedName';

type Props = {
  record: FortuneRecord | null;
  hideNames: boolean;
  onClose: () => void;
};

export function HistoryDetailModal({ record, hideNames, onClose }: Props) {
  const { t, i18n } = useTranslation();
  const landscape = useLandscape();
  const { height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const padY = landscape ? spacing.sm : spacing.lg;
  const padX = landscape ? spacing.md : spacing.lg;
  const overlayPad = {
    paddingTop: Math.max(padY, insets.top + spacing.xs),
    paddingBottom: Math.max(padY, insets.bottom + spacing.xs),
    paddingLeft: Math.max(padX, insets.left + spacing.xs),
    paddingRight: Math.max(padX, insets.right + spacing.xs),
  };
  const maxCardHeight = Math.max(
    160,
    windowHeight - overlayPad.paddingTop - overlayPad.paddingBottom,
  );
  const closeReserve = 72;
  const live =
    record && typeof record.remainingCount === 'number'
      ? fortuneMeaning(i18n.language, record.remainingCount)
      : null;
  const label = live?.label ?? record?.label ?? '';
  const text = live?.text ?? record?.meaningText ?? '';
  const extra = live?.extra;

  return (
    <Modal visible={Boolean(record)} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.overlay, overlayPad]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" />
        {record ? (
          <LinearGradient
            colors={['#FFF8FB', '#FFFFFF', '#FFF4F8']}
            style={[styles.card, { maxHeight: maxCardHeight }]}
          >
            <ScrollView
              style={[styles.scroll, { maxHeight: maxCardHeight - closeReserve }]}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
              nestedScrollEnabled={Platform.OS === 'android'}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={styles.hearts}>♥ · ♥ · ♥</Text>
              <View style={styles.nameRow}>
                {hideNames ? (
                  <MaskedName
                    name={record.personName}
                    size={22}
                    color={colors.primaryDark}
                    style={styles.maskedName}
                  />
                ) : (
                  <Text style={styles.name}>{record.personName.trim()}</Text>
                )}
                {record.personAge != null ? (
                  <Text style={styles.age}>
                    {record.personAge} {ageYearsWord(record.personAge, i18n.language, t('home.years'))}
                  </Text>
                ) : null}
              </View>
              <Text style={styles.forDate}>
                {record.fortuneDate
                  ? t('home.historyForDate', { date: formatStoredDate(record.fortuneDate) })
                  : t('home.lastResults')}
              </Text>
              <View style={styles.divider}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerHeart}>♥</Text>
                <View style={styles.dividerLine} />
              </View>
              <Text style={styles.label}>{label}</Text>
              {text ? <Text style={styles.text}>{text}</Text> : null}
              {extra ? <Text style={styles.extra}>{t('result.extra', { text: extra })}</Text> : null}
              <Text style={styles.heartsBottom}>♡  ♥  ♡</Text>
              <Text style={styles.doneAt}>
                {t('home.historyCompletedAt', { date: formatStoredDateTime(record.createdAt) })}
              </Text>
            </ScrollView>
            <Button title={t('common.close')} onPress={onClose} style={styles.closeBtn} />
          </LinearGradient>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 420,
    minHeight: 0,
    borderRadius: radii.xl,
    paddingTop: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    alignItems: 'stretch',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.primarySoft,
    ...shadow.card,
  },
  scroll: {
    flexGrow: 0,
    flexShrink: 1,
    minHeight: 0,
  },
  scrollContent: {
    alignItems: 'center',
    paddingBottom: spacing.sm,
  },
  hearts: {
    color: colors.primaryDark,
    letterSpacing: 4,
    fontSize: 14,
    opacity: 0.85,
    marginBottom: spacing.sm,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
    width: '100%',
    maxWidth: '100%',
  },
  maskedName: {
    flex: 1,
    width: undefined,
    minWidth: 0,
  },
  name: {
    ...typography.title,
    fontSize: 24,
    lineHeight: 30,
    color: colors.primaryDark,
    textAlign: 'center',
  },
  age: {
    ...typography.subtitle,
    color: colors.primaryDark,
  },
  forDate: {
    ...typography.subtitle,
    marginTop: 4,
    textAlign: 'center',
    color: colors.primaryDark,
    opacity: 0.8,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
    width: '100%',
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.primarySoft,
  },
  dividerHeart: {
    color: colors.primary,
    fontSize: 14,
  },
  label: {
    textAlign: 'center',
    fontSize: 26,
    fontWeight: '700',
    color: colors.primaryDark,
    marginBottom: 8,
  },
  text: {
    ...typography.body,
    textAlign: 'center',
    color: colors.text,
  },
  extra: {
    marginTop: 12,
    textAlign: 'center',
    color: colors.textMuted,
    fontStyle: 'italic',
  },
  heartsBottom: {
    marginTop: spacing.md,
    color: colors.primary,
    letterSpacing: 6,
    fontSize: 16,
  },
  doneAt: {
    ...typography.subtitle,
    fontSize: 13,
    marginTop: spacing.sm,
    textAlign: 'center',
  },
  closeBtn: {
    alignSelf: 'stretch',
    marginTop: spacing.md,
  },
});
