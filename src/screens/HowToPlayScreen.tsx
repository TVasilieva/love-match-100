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

export default function HowToPlayScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const landscape = useLandscape();
  const [step, setStep] = useState(0);
  const current = HOW_TO_STEPS[step];
  const [cells, setCells] = useState(() => boardForStep(HOW_TO_STEPS[0]));

  useLayoutEffect(() => {
    navigation.setOptions({ title: t('tutorial.title') });
  }, [navigation, t]);

  useEffect(() => {
    setCells(boardForStep(HOW_TO_STEPS[step]));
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

  const onPressCell = (id: string) => {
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
    if (step >= HOW_TO_STEPS.length - 1) {
      finish();
      return;
    }
    setStep((value) => value + 1);
  };

  const coach = (
    <View style={[styles.coach, landscape && styles.coachLandscape]}>
      <Text style={styles.stepLabel}>
        {step + 1}/{HOW_TO_STEPS.length}
      </Text>
      <Text style={styles.message}>{t(current.messageKey)}</Text>
      <Text style={styles.hint}>{t('tutorial.tapPair')}</Text>
    </View>
  );

  const board = (
    <View style={[styles.boardWrap, landscape && styles.boardWrapLandscape]}>
      <DigitBoard
        cells={cells}
        columns={current.columns}
        highlightIds={targetIds}
        compact={landscape}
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
          title={step >= HOW_TO_STEPS.length - 1 ? t('tutorial.done') : t('tutorial.next')}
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
  },
  hint: {
    ...typography.subtitle,
    color: colors.primaryDark,
  },
  boardWrap: {
    minHeight: 140,
    maxHeight: 200,
    marginBottom: spacing.md,
  },
  boardWrapLandscape: {
    flex: 1,
    maxHeight: undefined,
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
