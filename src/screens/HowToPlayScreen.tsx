import React, { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { DigitBoard } from '../components/game/DigitBoard';
import { Button } from '../components/ui/Button';
import { Screen } from '../components/ui/Screen';
import { boardForStep, HOW_TO_STEPS, trySelectDemoCell } from '../engine/howToPlayDemo';
import { useLandscape } from '../hooks/useLandscape';
import { AppStackParamList } from '../navigation/types';
import { markHowToPlayDone } from '../storage/tutorial';
import { colors, radii, spacing, typography } from '../theme';

type Props = NativeStackScreenProps<AppStackParamList, 'HowToPlay'>;

const INTRO_COACH_KEYS = ['tutorial.coachColumns', 'tutorial.coachPairs', 'tutorial.coachRows'] as const;

export default function HowToPlayScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const landscape = useLandscape();
  const [step, setStep] = useState(0);
  const [introCoach, setIntroCoach] = useState(0);
  const current = HOW_TO_STEPS[step];
  const [cells, setCells] = useState(() => boardForStep(HOW_TO_STEPS[0]));

  useLayoutEffect(() => {
    navigation.setOptions({ title: t('tutorial.title') });
  }, [navigation, t]);

  useEffect(() => {
    setCells(boardForStep(HOW_TO_STEPS[step]));
    if (HOW_TO_STEPS[step].id === 'intro') {
      setIntroCoach(0);
    }
  }, [step]);

  const targetIds = useMemo(() => {
    return current.targets.map((index) => cells[index]?.id).filter(Boolean) as string[];
  }, [cells, current]);

  const finish = async () => {
    await markHowToPlayDone();
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Home');
    }
  };

  const isIntro = current.id === 'intro';
  const drillIndex = isIntro ? 0 : step;
  const drillCount = HOW_TO_STEPS.length - 1;

  const coachMessage = isIntro
    ? t(INTRO_COACH_KEYS[introCoach] ?? INTRO_COACH_KEYS[0])
    : t(current.messageKey);

  const onPressCell = (id: string) => {
    if (isIntro) {
      return;
    }
    const result = trySelectDemoCell(cells, id, targetIds);
    setCells(result.cells);
    if (!result.crossedPair) {
      return;
    }
    if (step >= HOW_TO_STEPS.length - 1) {
      finish();
      return;
    }
    setStep((value) => value + 1);
  };

  const onSkip = () => finish();

  const onNext = () => {
    if (isIntro) {
      if (introCoach < INTRO_COACH_KEYS.length - 1) {
        setIntroCoach((value) => value + 1);
        return;
      }
      setStep(1);
      return;
    }
    if (step >= HOW_TO_STEPS.length - 1) {
      finish();
      return;
    }
    setStep((value) => value + 1);
  };

  const coach = (
    <View style={[styles.coach, landscape && styles.coachLandscape]}>
      <Text style={styles.stepLabel}>
        {isIntro
          ? t('tutorial.coachStep', { current: introCoach + 1, total: INTRO_COACH_KEYS.length })
          : `${drillIndex}/${drillCount}`}
      </Text>
      <Text style={styles.message}>{coachMessage}</Text>
      {isIntro ? (
        <Text style={styles.hint}>{t('tutorial.coachIntroHint')}</Text>
      ) : (
        <>
          <Text style={styles.hint}>{t('tutorial.tapPair')}</Text>
          <Text style={styles.note}>{t('tutorial.demoNote')}</Text>
        </>
      )}
    </View>
  );

  const board = (
    <View style={[styles.boardWrap, landscape && styles.boardWrapLandscape, isIntro && styles.boardWrapIntro]}>
      {isIntro ? (
        <View style={styles.arrowRow}>
          <Text style={styles.arrowCue}>←</Text>
          <Text style={styles.arrowLabel}>{t('tutorial.coachPan')}</Text>
        </View>
      ) : null}
      <DigitBoard
        cells={cells}
        columns={current.columns}
        highlightIds={isIntro ? [] : targetIds}
        compact={landscape && !isIntro}
        interactive={!isIntro}
        onPress={onPressCell}
      />
    </View>
  );

  return (
    <Screen withHeader scroll={false}>
      <View style={[styles.body, landscape && styles.bodyLandscape]}>
        {landscape ? (
          <>
            <View style={styles.side}>{coach}</View>
            <View style={styles.sideGrow}>{board}</View>
          </>
        ) : (
          <>
            {coach}
            {board}
          </>
        )}
      </View>

      <View style={styles.actions}>
        <Button title={t('tutorial.skip')} variant="secondary" onPress={onSkip} style={styles.btn} />
        <Button
          title={
            isIntro && introCoach < INTRO_COACH_KEYS.length - 1
              ? t('tutorial.next')
              : step >= HOW_TO_STEPS.length - 1
                ? t('tutorial.done')
                : isIntro
                  ? t('tutorial.toPairs')
                  : t('tutorial.next')
          }
          onPress={onNext}
          style={styles.btn}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    minHeight: 0,
  },
  bodyLandscape: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  side: {
    width: '38%',
    minWidth: 220,
    maxWidth: 360,
  },
  sideGrow: {
    flex: 1,
    minWidth: 0,
    minHeight: 0,
  },
  coach: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.gold,
    marginBottom: spacing.md,
    gap: 6,
  },
  coachLandscape: {
    marginBottom: 0,
    flex: 1,
  },
  stepLabel: {
    ...typography.label,
  },
  message: {
    ...typography.body,
    fontWeight: '700',
    fontSize: 17,
    lineHeight: 22,
  },
  hint: {
    ...typography.subtitle,
    color: colors.primaryDark,
  },
  note: {
    ...typography.subtitle,
    fontSize: 13,
  },
  boardWrap: {
    minHeight: 140,
    maxHeight: 200,
    marginBottom: spacing.md,
  },
  boardWrapIntro: {
    maxHeight: 260,
    minHeight: 180,
  },
  boardWrapLandscape: {
    flex: 1,
    maxHeight: undefined,
    marginBottom: 0,
  },
  arrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
    paddingHorizontal: 4,
  },
  arrowCue: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.primary,
  },
  arrowLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primaryDark,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  btn: {
    flex: 1,
  },
});