import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useMusicActions } from '../../context/MusicContext';
import { formatBirthDate, fortuneDateBounds } from '../../utils/validation';
import { colors, radii, spacing, typography } from '../../theme';
import { HoverPress, isHovered } from '../../theme/press';
import { Button } from './Button';
import { IconBack, IconForward } from './Icons';

type Props = {
  visible: boolean;
  selected?: string;
  onClose: () => void;
  onSelect: (formatted: string) => void;
};

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

export function BaseCalendarModal({ visible, selected, onClose, onSelect }: Props) {
  const { t, i18n } = useTranslation();
  const { playKeyClick } = useMusicActions();
  const bounds = useMemo(() => fortuneDateBounds(), []);
  const minMonthTs = bounds.min.getTime();
  const parsedSelected = selected?.trim() ? selected : undefined;

  const monthForOpen = useMemo(() => {
    if (parsedSelected) {
      const parts = parsedSelected.split('.');
      if (parts.length === 3) {
        const day = Number(parts[0]);
        const month = Number(parts[1]) - 1;
        const year = Number(parts[2]);
        const candidate = new Date(year, month, day);
        if (!Number.isNaN(candidate.getTime())) {
          return startOfMonth(candidate);
        }
      }
    }
    return startOfMonth(bounds.min);
  }, [bounds.min, minMonthTs, parsedSelected]);

  const [viewMonth, setViewMonth] = useState(monthForOpen);
  const wasVisible = useRef(false);

  useEffect(() => {
    if (visible && !wasVisible.current) {
      setViewMonth(monthForOpen);
    }
    wasVisible.current = visible;
  }, [visible, monthForOpen]);

  const monthLabel = useMemo(
    () =>
      new Intl.DateTimeFormat(i18n.language, { month: 'long', year: 'numeric' }).format(viewMonth),
    [i18n.language, viewMonth],
  );

  const weekdaysRaw = t('baseCalendar.weekdays', { returnObjects: true });
  const weekdays = Array.isArray(weekdaysRaw) ? weekdaysRaw : [];

  const cells = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const first = new Date(year, month, 1);
    const startPad = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const list: Array<{ date: Date | null; key: string }> = [];
    for (let i = 0; i < startPad; i += 1) {
      list.push({ date: null, key: `e-${i}` });
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      list.push({ date: new Date(year, month, day), key: `d-${day}` });
    }
    return list;
  }, [viewMonth]);

  const canPrev =
    startOfMonth(viewMonth).getTime() > startOfMonth(bounds.min).getTime();
  const canNext =
    startOfMonth(viewMonth).getTime() < startOfMonth(bounds.max).getTime();

  const shiftMonth = useCallback((delta: number) => {
    setViewMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  }, []);

  const goPrevMonth = () => {
    if (!canPrev) {
      return;
    }
    playKeyClick();
    shiftMonth(-1);
  };

  const goNextMonth = () => {
    if (!canNext) {
      return;
    }
    playKeyClick();
    shiftMonth(1);
  };

  const dismiss = () => {
    playKeyClick();
    onClose();
  };

  const pick = (date: Date) => {
    playKeyClick();
    onSelect(formatBirthDate(date));
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={dismiss}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={dismiss} accessibilityRole="button" />
        <View style={styles.card}>
          <Text style={styles.title}>{t('baseCalendar.title')}</Text>
          <View style={styles.monthRow}>
            <Pressable
              disabled={!canPrev}
              onPress={goPrevMonth}
              accessibilityRole="button"
              accessibilityLabel={t('baseCalendar.prevMonth')}
              style={(state: HoverPress) => [
                styles.monthBtn,
                !canPrev && styles.monthBtnDisabled,
                isHovered(state) && canPrev && styles.monthBtnHover,
                state.pressed && canPrev && styles.monthBtnPressed,
              ]}
            >
              <IconBack size={22} color={canPrev ? colors.primaryDark : colors.textMuted} />
            </Pressable>
            <Text style={styles.monthLabel}>{monthLabel}</Text>
            <Pressable
              disabled={!canNext}
              onPress={goNextMonth}
              accessibilityRole="button"
              accessibilityLabel={t('baseCalendar.nextMonth')}
              style={(state: HoverPress) => [
                styles.monthBtn,
                !canNext && styles.monthBtnDisabled,
                isHovered(state) && canNext && styles.monthBtnHover,
                state.pressed && canNext && styles.monthBtnPressed,
              ]}
            >
              <IconForward size={22} color={canNext ? colors.primaryDark : colors.textMuted} />
            </Pressable>
          </View>
          <View style={styles.weekRow}>
            {weekdays.map((label, index) => (
              <Text
                key={`${label}-${index}`}
                style={[styles.weekCell, index >= 5 ? styles.weekCellWeekend : null]}
              >
                {label}
              </Text>
            ))}
          </View>
          <View style={styles.grid}>
            {cells.map(({ date, key }) => {
              if (!date) {
                return <View key={key} style={styles.dayCell} />;
              }
              const inRange = date >= bounds.min && date <= bounds.max;
              const selectedDay = parsedSelected
                ? formatBirthDate(date) === parsedSelected.trim()
                : false;
              const weekend = date.getDay() === 0 || date.getDay() === 6;
              return (
                <View key={key} style={styles.dayCell}>
                  <Pressable
                    disabled={!inRange}
                    onPress={() => pick(date)}
                    accessibilityState={{ disabled: !inRange }}
                    style={(state: HoverPress) => [
                      styles.dayBtn,
                      selectedDay && styles.daySelected,
                      !selectedDay && inRange && isHovered(state) && styles.dayBtnHover,
                      !selectedDay && inRange && state.pressed && styles.dayBtnPressed,
                      !inRange && styles.dayDisabled,
                    ]}
                    accessibilityRole="button"
                  >
                    <Text
                      style={[
                        styles.dayText,
                        !selectedDay && weekend && inRange ? styles.dayTextWeekend : null,
                        selectedDay && styles.dayTextSelected,
                        !inRange && !weekend ? styles.dayTextDisabled : null,
                        !inRange && weekend ? styles.dayTextWeekendDisabled : null,
                      ]}
                    >
                      {date.getDate()}
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
          <Button title={t('common.cancel')} variant="secondary" onPress={onClose} />
        </View>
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
    padding: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.lg,
    gap: spacing.md,
  },
  title: {
    ...typography.title,
    textAlign: 'center',
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  monthBtn: {
    padding: spacing.xs,
    borderRadius: radii.md,
  },
  monthBtnHover: {
    backgroundColor: colors.surfaceSoft,
  },
  monthBtnPressed: {
    backgroundColor: colors.surfaceSoft,
    opacity: 0.85,
  },
  monthBtnDisabled: {
    opacity: 0.35,
  },
  monthLabel: {
    ...typography.body,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  weekRow: {
    flexDirection: 'row',
  },
  weekCell: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
  },
  weekCellWeekend: {
    color: colors.primaryDark,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayBtn: {
    width: '78%',
    aspectRatio: 1,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  daySelected: {
    backgroundColor: colors.primary,
  },
  dayBtnHover: {
    backgroundColor: colors.surfaceSoft,
  },
  dayBtnPressed: {
    backgroundColor: colors.surfaceSoft,
    opacity: 0.9,
  },
  dayDisabled: {
    opacity: 0.25,
  },
  dayText: {
    fontSize: 15,
    lineHeight: 18,
    fontWeight: '600',
    color: colors.text,
    textAlign: 'center',
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  dayTextWeekend: {
    color: colors.primaryDark,
  },
  dayTextSelected: {
    color: colors.textOnPrimary,
  },
  dayTextDisabled: {
    color: colors.textMuted,
  },
  dayTextWeekendDisabled: {
    color: colors.borderStrong,
  },
});