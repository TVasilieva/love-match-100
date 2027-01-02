import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, ScrollView, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { DigitBoard } from '../components/game/DigitBoard';
import { GameControlsCoach } from '../components/game/GameControlsCoach';
import { Button } from '../components/ui/Button';
import { Screen } from '../components/ui/Screen';
import { boardForStep, HOW_TO_STEPS, trySelectDemoCell } from '../engine/howToPlayDemo';
import { useLandscape } from '../hooks/useLandscape';
import { AppStackParamList } from '../navigation/types';
import { markHowToPlayDone } from '../storage/tutorial';
import { colors, radii, spacing, typography } from '../theme';

type Props = NativeStackScreenProps<AppStackParamList, 'HowToPlay'>;

export default function HowToPlayScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const landscape = useLandscape();
  const [step, setStep] = useState(0);
  const current = HOW_TO_STEPS[step];
  const [cells, setCells] = useState(() => boardForStep(HOW_TO_STEPS[0]));
  const cellsRef = useRef(cells);
  cellsRef.current = cells;
  const total = HOW_TO_STEPS.length;
  const isLast = step >= total - 1;
  const canGoPrev = step > 0;
  const advanceFrame = useRef<number | null>(null);
  const stepRef = useRef(step);
  stepRef.current = step;

  useLayoutEffect(() => {
    navigation.setOptions({ title: t('tutorial.title') });
  }, [navigation, t]);

  const clearAdvance = () => {
    if (advanceFrame.current != null) {
      clearTimeout(advanceFrame.current);
      advanceFrame.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearAdvance();
    };
  }, []);

  const showStep = (nextStep: number) => {
    const nextCells = boardForStep(HOW_TO_STEPS[nextStep]);
    cellsRef.current = nextCells;
    setStep(nextStep);
    setCells(nextCells);
  };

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

  const observeOnly = Boolean(current.observeOnly);
  const controlsStep = current.id === 'controls';
  const coachMessage = t(current.messageKey);

  const onPressCell = (id: string) => {
    if (observeOnly) {
      return;
    }
    const result = trySelectDemoCell(cellsRef.current, id, targetIds);
    cellsRef.current = result.cells;
    setCells(result.cells);
    if (!result.crossedPair) {
      return;
    }
    // Paint the crossed pair first so hearts measure these cells, then swap the board
    // in one update. Step and cells must change together or the next columns reuse this grid.
    if (advanceFrame.current != null) {
      clearTimeout(advanceFrame.current);
    }
    // One short beat: crossed cells stay mounted so the heart burst can measure them.
    advanceFrame.current = setTimeout(() => {
      advanceFrame.current = null;
      const currentStep = stepRef.current;
      if (currentStep >= total - 1) {
        finish();
        return;
      }
      showStep(currentStep + 1);
    }, 40);
  };

  const onSkip = () => {
    clearAdvance();
    finish();
  };

  const onNext = () => {
    clearAdvance();
    if (isLast) {
      finish();
      return;
    }
    showStep(step + 1);
  };

  const onPrev = () => {
    clearAdvance();
    if (stepRef.current <= 0) {
      return;
    }
    showStep(stepRef.current - 1);
  };

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stepRef.current <= 0) {
        return false;
      }
      onPrev();
      return true;
    });
    return () => sub.remove();
  }, []);

  const coachCopy = (
    <>
      <Text style={styles.stepLabel}>
        {t('tutorial.coachStep', { current: step + 1, total })}
      </Text>
      <Text style={[styles.message, landscape && styles.messageLandscape]}>{coachMessage}</Text>
      {observeOnly ? (
        <Text style={[styles.hint, landscape && styles.hintLandscape]}>
          {t('tutorial.coachIntroHint')}
        </Text>
      ) : (
        <>
          <Text style={[styles.hint, landscape && styles.hintLandscape]}>{t('tutorial.tapPair')}</Text>
          <Text style={[styles.note, landscape && styles.noteLandscape]}>{t('tutorial.demoNote')}</Text>
        </>
      )}
    </>
  );

  const coach = (
    <View style={[styles.coach, landscape && styles.coachLandscape]}>
      {landscape ? (
        <ScrollView
          style={styles.coachScroll}
          contentContainerStyle={styles.coachScrollContent}
          showsVerticalScrollIndicator={false}
        >
          {coachCopy}
        </ScrollView>
      ) : (
        coachCopy
      )}
    </View>
  );

  const board = (
    <View
      style={[
        styles.boardWrap,
        landscape && styles.boardWrapLandscape,
        current.id === 'wrap' && styles.boardWrapFit,
      ]}
    >
      <DigitBoard
        key={current.id}
        cells={cells}
        columns={current.columns}
        highlightIds={observeOnly ? [] : targetIds}
        compact={landscape}
        pinTopLeft={landscape}
        interactive={!observeOnly}
        panZoomEnabled
        coachMode={
          current.id === 'intro'
            ? 'scroll'
            : current.id === 'zoom'
              ? 'zoom'
              : undefined
        }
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
            <View style={styles.sideGrow}>{controlsStep ? <GameControlsCoach /> : board}</View>
          </>
        ) : (
          <>
            {coach}
            {controlsStep ? <GameControlsCoach /> : board}
          </>
        )}
      </View>

      <View style={styles.actions}>
        {canGoPrev ? (
          <Button
            title={t('common.back')}
            variant="secondary"
            onPress={onPrev}
            compact={observeOnly || isLast}
            style={styles.btn}
          />
        ) : null}
        <Button
          title={t('tutorial.skip')}
          variant="secondary"
          onPress={onSkip}
          compact={canGoPrev && (observeOnly || isLast)}
          style={styles.btn}
        />
        {observeOnly || isLast ? (
          <Button
            title={isLast ? t('tutorial.done') : t('tutorial.next')}
            onPress={onNext}
            compact={canGoPrev}
            style={styles.btn}
          />
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    minHeight: 0,
    justifyContent: 'flex-start',
    width: '100%',
  },
  bodyLandscape: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  side: {
    width: '38%',
    minWidth: 0,
    maxWidth: 360,
    flexShrink: 1,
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
    minWidth: 0,
    minHeight: 0,
    overflow: 'hidden',
    padding: spacing.sm,
  },
  coachScroll: {
    flex: 1,
    minHeight: 0,
  },
  coachScrollContent: {
    gap: 6,
    flexGrow: 1,
    paddingRight: 2,
  },
  stepLabel: {
    ...typography.label,
  },
  message: {
    ...typography.body,
    fontWeight: '700',
    fontSize: 17,
    lineHeight: 22,
    maxWidth: '100%',
  },
  messageLandscape: {
    fontSize: 15,
    lineHeight: 20,
  },
  hint: {
    ...typography.subtitle,
    color: colors.primaryDark,
    maxWidth: '100%',
  },
  hintLandscape: {
    fontSize: 13,
    lineHeight: 18,
  },
  note: {
    ...typography.subtitle,
    fontSize: 13,
    maxWidth: '100%',
  },
  noteLandscape: {
    fontSize: 12,
    lineHeight: 16,
  },
  boardWrap: {
    flexGrow: 1,
    flexShrink: 1,
    width: '100%',
    alignSelf: 'stretch',
    minHeight: 120,
    marginBottom: spacing.sm,
  },
  boardWrapFit: {
    minHeight: 180,
  },
  boardWrapLandscape: {
    flex: 1,
    marginBottom: 0,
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