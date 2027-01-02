import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import Svg, { Path } from 'react-native-svg';
import { useDailyStreak } from '../../context/DailyStreakContext';
import { useMusicActions } from '../../context/MusicContext';
import { DAILY_REWARDS, DAILY_STREAK_DAYS, DailyRewardGrant } from '../../monetization/dailyRewards';
import { useLandscape } from '../../hooks/useLandscape';
import { colors, radii, shadow, spacing, typography } from '../../theme';
import { Button } from '../ui/Button';
import { IconClose, IconHint } from '../ui/Icons';
import { IconCoin } from '../shop/CoinArt';
import { HoverPress, isHovered } from '../../theme/press';

const TRACK_CIRCLE = 32;
const DAY_COLUMN_CIRCLE = 36;

type StepState = 'done' | 'today' | 'upcoming';

type Pill = {
  reward: DailyRewardGrant;
  state: StepState;
};

function rewardSummary(t: TFunction, coins: number, hints: number, autos: number): string {
  const parts: string[] = [];
  if (coins > 0) {
    parts.push(t('dailyStreak.rewardCoins', { count: coins }));
  }
  if (hints > 0) {
    parts.push(t('dailyStreak.rewardHints', { count: hints }));
  }
  if (autos > 0) {
    parts.push(t('dailyStreak.rewardAutos', { count: autos }));
  }
  return parts.join(', ') || t('dailyStreak.rewardEmpty');
}

function IconAuto({ size = 22, color = colors.textOnPrimary }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M13.2 2.5L5 13.4h6l-1 8.1 8.2-10.9h-6l1-8.1z"
        fill={`${color}33`}
        stroke={color}
        strokeWidth={2.2}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function StepRewardMicro({
  coins,
  hints,
  autos,
  state,
  finale,
  besideDot,
}: {
  coins: number;
  hints: number;
  autos: number;
  state: StepState;
  finale: boolean;
  /** Landscape column: icons to the right of the day circle. */
  besideDot?: boolean;
}) {
  const muted = state === 'upcoming' && !finale;
  const iconColor = muted ? colors.textPlaceholder : colors.primaryDark;
  return (
    <View
      style={[
        styles.stepMicro,
        besideDot && styles.stepMicroBesideDot,
        besideDot && finale && styles.stepMicroBesideDotStacked,
      ]}
    >
      {coins > 0 ? (
        <View style={styles.stepMicroPart}>
          <IconCoin size={11} />
          <Text style={[styles.stepMicroText, muted && styles.stepMicroMuted, finale && styles.stepMicroFinale]}>
            {coins}
          </Text>
        </View>
      ) : null}
      {hints > 0 ? (
        <View style={styles.stepMicroPart}>
          <IconHint size={10} color={iconColor} />
          <Text style={[styles.stepMicroText, muted && styles.stepMicroMuted, finale && styles.stepMicroFinale]}>
            {hints}
          </Text>
        </View>
      ) : null}
      {autos > 0 ? (
        <View style={styles.stepMicroPart}>
          <IconAuto size={10} color={iconColor} />
          <Text style={[styles.stepMicroText, muted && styles.stepMicroMuted, finale && styles.stepMicroFinale]}>
            {autos}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

/** Portrait: 7 days in one horizontal row, straight connectors. */
function StreakPathTrack({
  pills,
  selectedDay,
  onSelectDay,
}: {
  pills: Pill[];
  selectedDay: number;
  onSelectDay: (day: number) => void;
}) {
  const { t } = useTranslation();

  return (
    <View style={styles.pathRoot}>
      <View style={styles.track} accessibilityRole="list">
        {pills.map(({ reward, state }, index) => {
          const done = state === 'done';
          const today = state === 'today';
          const finale = reward.day === DAILY_STREAK_DAYS;
          const selected = selectedDay === reward.day;

          return (
            <React.Fragment key={reward.day}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={t('dailyStreak.dayA11y', {
                  day: reward.day,
                  reward: rewardSummary(t, reward.coins, reward.hints, reward.autos),
                })}
                onPress={() => onSelectDay(reward.day)}
                style={(hp: HoverPress) => [
                  styles.trackStepWrap,
                  selected && styles.trackStepWrapSelected,
                  isHovered(hp) && !selected && styles.trackStepWrapPress,
                ]}
              >
                <View style={styles.trackCircleSlot}>
                  <View
                    style={[
                      styles.trackStep,
                      done && styles.trackStepDone,
                      today && styles.trackStepToday,
                      finale && !selected && styles.trackStepFinale,
                      selected && styles.trackStepSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.trackStepText,
                        (done || today) && styles.trackStepTextActive,
                        finale && styles.trackStepTextFinale,
                      ]}
                    >
                      {reward.day}
                    </Text>
                  </View>
                </View>
                <StepRewardMicro
                  coins={reward.coins}
                  hints={reward.hints}
                  autos={reward.autos}
                  state={state}
                  finale={finale}
                />
              </Pressable>
              {index < pills.length - 1 ? (
                <View style={styles.trackConnector}>
                  <View style={[styles.trackLine, done && styles.trackLineDone]} />
                </View>
              ) : null}
            </React.Fragment>
          );
        })}
      </View>
    </View>
  );
}

function DayDot({
  day,
  state,
  selected,
  finale,
  size = DAY_COLUMN_CIRCLE,
}: {
  day: number;
  state: StepState;
  selected: boolean;
  finale: boolean;
  size?: number;
}) {
  const done = state === 'done';
  const today = state === 'today';
  return (
    <View
      style={[
        styles.columnDot,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
        },
        done && styles.columnDotDone,
        today && styles.columnDotToday,
        finale && !selected && styles.columnDotFinale,
        selected && styles.columnDotSelected,
      ]}
    >
      <Text
        style={[
          styles.columnDotText,
          size <= TRACK_CIRCLE && styles.columnDotTextCompact,
          (done || today) && styles.columnDotTextOn,
        ]}
      >
        {day}
      </Text>
    </View>
  );
}

function VerticalDayColumn({
  pills,
  selectedDay,
  onSelectDay,
}: {
  pills: Pill[];
  selectedDay: number;
  onSelectDay: (day: number) => void;
}) {
  const { t } = useTranslation();

  return (
    <View style={styles.dayColumn}>
      {pills.map(({ reward, state }, index) => {
        const selected = selectedDay === reward.day;
        const done = state === 'done';
        const finale = reward.day === DAILY_STREAK_DAYS;
        const isLast = index === pills.length - 1;
        return (
          <View key={reward.day} style={styles.dayColumnStep}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={t('dailyStreak.dayA11y', {
                day: reward.day,
                reward: rewardSummary(t, reward.coins, reward.hints, reward.autos),
              })}
              onPress={() => onSelectDay(reward.day)}
              style={(hp: HoverPress) => [
                styles.landscapeDayRow,
                isHovered(hp) && !selected && styles.landscapeDayRowPress,
              ]}
            >
              <DayDot
                day={reward.day}
                state={state}
                selected={selected}
                finale={finale}
                size={TRACK_CIRCLE}
              />
              <View style={styles.landscapeMicroRail}>
                <StepRewardMicro
                  coins={reward.coins}
                  hints={reward.hints}
                  autos={reward.autos}
                  state={state}
                  finale={finale}
                  besideDot
                />
              </View>
            </Pressable>
            {!isLast ? (
              <View style={styles.landscapeLineSlot}>
                <View style={[styles.dayColumnLine, done && styles.dayColumnLineDone]} />
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

function DetailRow({
  icon,
  label,
  amount,
}: {
  icon: React.ReactNode;
  label: string;
  amount: number;
}) {
  return (
    <View style={styles.detailRow}>
      <LinearGradient
        colors={[colors.primary, colors.primaryDark]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.detailIcon}
      >
        {icon}
      </LinearGradient>
      <View style={styles.detailText}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailAmount}>+{amount}</Text>
      </View>
    </View>
  );
}

function DayRewardDetail({
  day,
  reward,
  isFocusDay,
  spacious,
  compact,
}: {
  day: number;
  reward: DailyRewardGrant;
  isFocusDay: boolean;
  spacious?: boolean;
  /** Landscape: summary only (icons live in the day column). */
  compact?: boolean;
}) {
  const { t } = useTranslation();
  const rows: React.ReactNode[] = [];
  if (reward.coins > 0) {
    rows.push(
      <DetailRow
        key="c"
        icon={<IconCoin size={22} />}
        label={t('coins.packCoinsLabel')}
        amount={reward.coins}
      />,
    );
  }
  if (reward.hints > 0) {
    rows.push(
      <DetailRow
        key="h"
        icon={<IconHint size={20} color={colors.textOnPrimary} />}
        label={t('coins.gainHintsLabel')}
        amount={reward.hints}
      />,
    );
  }
  if (reward.autos > 0) {
    rows.push(
      <DetailRow
        key="a"
        icon={<IconAuto size={18} />}
        label={t('coins.gainAutosLabel')}
        amount={reward.autos}
      />,
    );
  }

  return (
    <View
      style={[
        styles.detailCard,
        isFocusDay && styles.detailCardFocus,
        spacious && styles.detailCardSpacious,
        compact && styles.detailCardCompact,
      ]}
    >
      <Text
        style={[
          styles.detailTitle,
          spacious && styles.detailTitleSpacious,
          compact && styles.detailTitleCompact,
        ]}
      >
        {isFocusDay
          ? t('dailyStreak.progressDay', { day, total: DAILY_STREAK_DAYS })
          : t('dailyStreak.dayDetailTitle', { day })}
      </Text>
      <Text
        style={[
          styles.detailSummary,
          spacious && styles.detailSummarySpacious,
          compact && styles.detailSummaryCompact,
        ]}
      >
        {rewardSummary(t, reward.coins, reward.hints, reward.autos)}
      </Text>
      {rows.length > 0 && !compact ? <View style={styles.detailRows}>{rows}</View> : null}
    </View>
  );
}

function StreakBodyCopy({
  t,
  streak,
  view,
  showcaseDay,
  day7,
  nextDayReward,
  blockMessage,
  centerCopy,
  landscapeCopy,
}: {
  t: TFunction;
  streak: ReturnType<typeof useDailyStreak>;
  view: ReturnType<typeof useDailyStreak>['view'];
  showcaseDay: number;
  day7: DailyRewardGrant;
  nextDayReward: DailyRewardGrant;
  blockMessage: string | null;
  centerCopy?: boolean;
  landscapeCopy?: boolean;
}) {
  const copyAlign = centerCopy ? styles.copyCenter : landscapeCopy ? styles.copyLandscape : null;
  return (
    <>
      {!streak.lastClaimed && showcaseDay < DAILY_STREAK_DAYS ? (
        <Text style={[styles.teaser, copyAlign]}>
          {t('dailyStreak.finaleTeaser', {
            reward: rewardSummary(t, day7.coins, day7.hints, day7.autos),
          })}
        </Text>
      ) : null}
      {streak.lastClaimed ? (
        <Text style={[styles.teaser, copyAlign]}>
          {t('dailyStreak.nextGift', {
            reward: rewardSummary(
              t,
              nextDayReward.coins,
              nextDayReward.hints,
              nextDayReward.autos,
            ),
          })}
        </Text>
      ) : null}
      {streak.lastClaimed ? (
        <Text style={[styles.claimed, copyAlign]}>
          {t('dailyStreak.claimed', {
            reward: rewardSummary(
              t,
              streak.lastClaimed.coins,
              streak.lastClaimed.hints,
              streak.lastClaimed.autos,
            ),
          })}
        </Text>
      ) : null}
      {blockMessage && !streak.canClaim && !streak.lastClaimed ? (
        <Text style={[styles.block, copyAlign]}>{blockMessage}</Text>
      ) : null}
      {view?.streakWillReset && streak.canClaim ? (
        <Text style={[styles.resetHint, copyAlign]}>{t('dailyStreak.streakReset')}</Text>
      ) : null}
    </>
  );
}

export function DailyStreakModal() {
  const { t } = useTranslation();
  const landscape = useLandscape();
  const { playKeyClick, playMatchChime } = useMusicActions();
  const streak = useDailyStreak();
  const [claiming, setClaiming] = useState(false);
  const [selectedDay, setSelectedDay] = useState(1);

  const view = streak.view;
  const pendingDay = view?.pendingReward.day ?? 1;
  const streakDay = view?.record.streakDay ?? 1;

  const pills = useMemo((): Pill[] => {
    const gotToday = streak.block === 'already_today' ? (streakDay === 1 ? 7 : streakDay - 1) : null;
    return DAILY_REWARDS.map((reward) => {
      let state: StepState = 'upcoming';
      if (streak.canClaim) {
        if (reward.day < pendingDay) {
          state = 'done';
        } else if (reward.day === pendingDay) {
          state = 'today';
        }
      } else if (gotToday !== null) {
        if (reward.day < gotToday) {
          state = 'done';
        } else if (reward.day === gotToday) {
          state = 'today';
        }
      } else if (reward.day < streakDay) {
        state = 'done';
      } else if (reward.day === streakDay) {
        state = 'today';
      }
      return { reward, state };
    });
  }, [pendingDay, streak.block, streak.canClaim, streakDay]);

  const focusDay = streak.lastClaimed?.day ?? pendingDay;
  const day7 = DAILY_REWARDS[DAILY_STREAK_DAYS - 1]!;
  const nextDayReward = view ? DAILY_REWARDS[view.record.streakDay - 1]! : day7;
  const selectedReward = DAILY_REWARDS[selectedDay - 1]!;

  useEffect(() => {
    if (streak.modalOpen) {
      setSelectedDay(focusDay);
    }
  }, [focusDay, streak.modalOpen]);

  useEffect(() => {
    if (streak.lastClaimed) {
      playMatchChime();
    }
  }, [playMatchChime, streak.lastClaimed]);

  const blockMessage = useMemo(() => {
    switch (streak.block) {
      case 'clock_rollback':
        return t('dailyStreak.blockClock');
      case 'too_soon':
        return t('dailyStreak.blockSoon');
      case 'already_today':
        return t('dailyStreak.blockToday');
      default:
        return null;
    }
  }, [streak.block, t]);

  const onClaim = async () => {
    if (claiming || !streak.canClaim) {
      return;
    }
    playKeyClick();
    setClaiming(true);
    try {
      await streak.claim();
    } finally {
      setClaiming(false);
    }
  };

  const close = () => {
    playKeyClick();
    streak.closeModal();
  };

  const onSelectDay = (day: number) => {
    playKeyClick();
    setSelectedDay(day);
  };

  const bodyCopy = (
    <StreakBodyCopy
      t={t}
      streak={streak}
      view={view}
      showcaseDay={focusDay}
      day7={day7}
      nextDayReward={nextDayReward}
      blockMessage={blockMessage}
      centerCopy={!landscape}
      landscapeCopy={landscape}
    />
  );

  const claimButton = streak.lastClaimed ? (
    <Button title={t('dailyStreak.done')} onPress={close} compact={landscape} />
  ) : (
    <Button
      title={t('dailyStreak.claim')}
      onPress={onClaim}
      disabled={!streak.canClaim || claiming}
      compact={landscape}
    />
  );

  const detailBlock = (
    <>
      {landscape ? (
        <Text style={styles.subtitleLandscape}>{t('dailyStreak.subtitle')}</Text>
      ) : null}
      {!landscape ? (
        <Text style={styles.tapHint}>{t('dailyStreak.tapDayHint')}</Text>
      ) : null}
      <DayRewardDetail
        day={selectedDay}
        reward={selectedReward}
        isFocusDay={selectedDay === focusDay}
        spacious={false}
        compact={landscape}
      />
      {bodyCopy}
    </>
  );

  if (!streak.modalOpen) {
    return null;
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={close}>
      <View style={[styles.overlay, landscape && styles.overlayLandscape]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityRole="button" />
        <View style={[styles.card, landscape && styles.cardLandscape, shadow.card]}>
          <LinearGradient
            colors={[colors.primarySoft, colors.surface]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.hero, landscape && styles.heroLandscape]}
          >
            <View style={styles.heroTop}>
              <Text
                style={[styles.title, landscape && styles.titleLandscape]}
                accessibilityRole="header"
              >
                {t('dailyStreak.title')}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('common.close')}
                onPress={close}
                style={(hp: HoverPress) => [styles.closeHit, isHovered(hp) && styles.closeHover]}
              >
                <IconClose size={landscape ? 20 : 22} color={colors.primaryDark} />
              </Pressable>
            </View>
            {!landscape ? <Text style={styles.subtitle}>{t('dailyStreak.subtitle')}</Text> : null}
          </LinearGradient>

          {landscape ? (
            <View style={styles.splitBody}>
              <View style={styles.splitLeftRail}>
                <ScrollView
                  style={styles.splitLeftScroll}
                  contentContainerStyle={styles.splitLeftContent}
                  showsVerticalScrollIndicator={false}
                >
                  <VerticalDayColumn pills={pills} selectedDay={selectedDay} onSelectDay={onSelectDay} />
                </ScrollView>
              </View>
              <View style={styles.splitRight}>
                <ScrollView
                  style={styles.splitRightScroll}
                  contentContainerStyle={styles.splitRightContent}
                  showsVerticalScrollIndicator
                  keyboardShouldPersistTaps="handled"
                >
                  {detailBlock}
                </ScrollView>
                <View style={styles.splitFooter}>{claimButton}</View>
              </View>
            </View>
          ) : (
            <>
              <View style={styles.trackBand}>
                <StreakPathTrack
                  pills={pills}
                  selectedDay={selectedDay}
                  onSelectDay={onSelectDay}
                />
              </View>
              <ScrollView
                style={styles.scroll}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator
                keyboardShouldPersistTaps="handled"
              >
                {detailBlock}
              </ScrollView>
              <View style={[styles.actions, styles.actionsPortrait]}>{claimButton}</View>
            </>
          )}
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
  overlayLandscape: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    height: '92%',
    maxHeight: '92%',
    minHeight: 0,
    flexDirection: 'column',
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    overflow: 'hidden',
  },
  cardLandscape: {
    maxWidth: 420,
    width: '84%',
    maxHeight: '86%',
    height: undefined,
    alignSelf: 'center',
  },
  hero: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
    flexShrink: 0,
  },
  heroLandscape: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    minWidth: 0,
  },
  title: {
    flex: 1,
    minWidth: 0,
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 26,
    letterSpacing: 0.15,
    color: colors.text,
    paddingTop: 6,
    paddingRight: spacing.xs,
  },
  titleLandscape: {
    fontSize: 18,
    lineHeight: 22,
    paddingTop: 4,
  },
  subtitle: {
    ...typography.body,
    color: colors.textMuted,
    marginTop: spacing.xs,
    fontSize: 14,
    lineHeight: 20,
  },
  subtitleLandscape: {
    ...typography.body,
    fontSize: 12,
    lineHeight: 17,
    color: colors.textMuted,
    flexShrink: 1,
  },
  closeHit: {
    width: 40,
    height: 40,
    flexShrink: 0,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeHover: {
    backgroundColor: colors.surfaceSoft,
  },
  trackBand: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.sm,
    flexShrink: 0,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surfaceSoft,
    overflow: 'visible',
  },
  pathRoot: {
    width: '100%',
    overflow: 'visible',
  },
  track: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    width: '100%',
  },
  trackStepWrap: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 4,
    zIndex: 2,
    borderRadius: radii.md,
  },
  trackStepWrapSelected: {
    zIndex: 3,
  },
  trackStepWrapPress: {
    opacity: 0.88,
  },
  trackCircleSlot: {
    height: TRACK_CIRCLE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackConnector: {
    flex: 1,
    minWidth: 6,
    height: TRACK_CIRCLE,
    justifyContent: 'center',
    zIndex: 0,
    paddingHorizontal: 2,
  },
  trackStep: {
    width: TRACK_CIRCLE,
    height: TRACK_CIRCLE,
    borderRadius: TRACK_CIRCLE / 2,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackStepDone: {
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceSoft,
  },
  trackStepToday: {
    borderColor: colors.primary,
    borderWidth: 3,
    backgroundColor: colors.primarySoft,
  },
  trackStepSelected: {
    borderColor: colors.primaryDark,
    ...shadow.soft,
  },
  trackStepFinale: {
    borderColor: colors.gold,
  },
  trackStepText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPlaceholder,
  },
  trackStepTextActive: {
    color: colors.primaryDark,
  },
  trackStepTextFinale: {
    color: colors.lilacDeep,
  },
  stepMicro: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 2,
    minHeight: 14,
    width: '100%',
  },
  stepMicroBesideDot: {
    width: 'auto',
    justifyContent: 'flex-start',
    flexWrap: 'nowrap',
    minHeight: 0,
  },
  stepMicroBesideDotStacked: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 1,
    flexWrap: 'nowrap',
  },
  stepMicroPart: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 1,
  },
  stepMicroText: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  stepMicroMuted: {
    color: colors.textPlaceholder,
  },
  stepMicroFinale: {
    color: colors.lilacDeep,
  },
  trackLine: {
    height: 3,
    width: '100%',
    borderRadius: 2,
    backgroundColor: colors.border,
  },
  trackLineDone: {
    backgroundColor: colors.primary,
  },
  scroll: {
    flex: 1,
    minHeight: 0,
  },
  scrollContent: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  splitBody: {
    flexShrink: 1,
    flexDirection: 'row',
    minHeight: 0,
  },
  splitLeftRail: {
    width: 92,
    flexGrow: 0,
    flexShrink: 0,
    borderRightWidth: 1,
    borderRightColor: colors.border,
    backgroundColor: colors.surfaceSoft,
    minHeight: 0,
  },
  splitLeftScroll: {
    flex: 1,
    minHeight: 0,
  },
  splitLeftContent: {
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    paddingLeft: spacing.md,
    paddingRight: spacing.xs,
    alignItems: 'stretch',
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  splitRight: {
    flex: 1,
    minWidth: 0,
    flexShrink: 1,
  },
  splitRightScroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  splitRightContent: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
    flexGrow: 0,
  },
  splitFooter: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  dayColumn: {
    alignItems: 'center',
    width: '100%',
  },
  dayColumnStep: {
    width: '100%',
  },
  landscapeDayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 0,
    paddingHorizontal: 0,
    borderRadius: radii.sm,
  },
  landscapeDayRowPress: {
    opacity: 0.9,
  },
  landscapeMicroRail: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
  landscapeLineSlot: {
    width: TRACK_CIRCLE,
    height: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  dayColumnLine: {
    width: 3,
    height: 8,
    borderRadius: 2,
    backgroundColor: colors.border,
  },
  dayColumnLineDone: {
    backgroundColor: colors.primary,
  },
  columnDot: {
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  columnDotDone: {
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceSoft,
  },
  columnDotToday: {
    borderColor: colors.primary,
    borderWidth: 3,
    backgroundColor: colors.primarySoft,
  },
  columnDotSelected: {
    borderColor: colors.primaryDark,
    ...shadow.soft,
  },
  columnDotFinale: {
    borderColor: colors.gold,
  },
  columnDotText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.textPlaceholder,
  },
  columnDotTextCompact: {
    fontSize: 12,
  },
  columnDotTextOn: {
    color: colors.primaryDark,
  },
  tapHint: {
    ...typography.label,
    textAlign: 'center',
    color: colors.textPlaceholder,
    fontSize: 12,
  },
  tapHintLandscape: {
    textAlign: 'left',
    fontSize: 11,
    color: colors.textMuted,
  },
  detailCardCompact: {
    padding: spacing.sm,
    gap: 4,
  },
  detailTitleCompact: {
    textAlign: 'left',
    fontSize: 10,
    letterSpacing: 0.35,
  },
  detailSummaryCompact: {
    textAlign: 'left',
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '700',
  },
  copyLandscape: {
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'left',
  },
  detailCard: {
    backgroundColor: colors.goldSoft,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
  },
  detailCardSpacious: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  detailCardFocus: {
    borderColor: colors.gold,
    borderWidth: 1.5,
  },
  detailTitle: {
    ...typography.label,
    color: colors.primaryDark,
    textAlign: 'center',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  detailTitleSpacious: {
    textAlign: 'left',
    fontSize: 12,
  },
  detailSummary: {
    ...typography.body,
    fontWeight: '700',
    textAlign: 'center',
    color: colors.text,
  },
  detailSummarySpacious: {
    textAlign: 'left',
    fontSize: 17,
    lineHeight: 24,
  },
  detailRows: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  detailIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailText: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  detailLabel: {
    ...typography.body,
    fontWeight: '600',
    flex: 1,
  },
  detailAmount: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  teaser: {
    ...typography.label,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
    fontSize: 13,
  },
  claimed: {
    ...typography.body,
    fontWeight: '700',
    textAlign: 'center',
    color: colors.primaryDark,
  },
  block: {
    ...typography.label,
    color: colors.textMuted,
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 18,
  },
  resetHint: {
    ...typography.label,
    color: colors.textPlaceholder,
    textAlign: 'center',
    fontSize: 13,
  },
  copyCenter: {
    textAlign: 'center',
  },
  actions: {
    padding: spacing.lg,
    paddingTop: spacing.md,
    flexShrink: 0,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  actionsPortrait: {
    paddingHorizontal: spacing.lg,
  },
});