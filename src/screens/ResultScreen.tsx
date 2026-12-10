import React, { useEffect, useLayoutEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Screen } from '../components/ui/Screen';
import { detailedMeanings, getClassicMeaning } from '../constants/meanings';
import { useAuth } from '../context/AuthContext';
import { reduceMeaningCount } from '../engine/matching';
import { useLandscape } from '../hooks/useLandscape';
import { readResultParams } from '../navigation/routeParams';
import { AppStackParamList } from '../navigation/types';
import { useRedirectNotFoundWhen } from '../navigation/useRedirectNotFound';
import { saveHistory } from '../storage/store';
import { colors, radii, spacing, typography } from '../theme';

type Props = NativeStackScreenProps<AppStackParamList, 'Result'>;

export default function ResultScreen({ navigation, route }: Props) {
  const { name, age, remainingCount, fortuneDate, readingId, valid } = readResultParams(
    route.params,
  );
  const { user } = useAuth();
  const { t } = useTranslation();
  const landscape = useLandscape();
  const count = valid ? reduceMeaningCount(remainingCount) : 0;
  const meaning = getClassicMeaning(count);
  const extra = detailedMeanings[count];
  const reduced = remainingCount !== count;

  useRedirectNotFoundWhen(navigation, !valid);

  useLayoutEffect(() => {
    navigation.setOptions({ title: t('result.title') });
  }, [navigation, t]);

  useEffect(() => {
    if (!user || !valid) {
      return;
    }
    saveHistory({
      id: readingId,
      ownerId: user.id,
      personName: name,
      personAge: age,
      remainingCount: count,
      label: meaning.label,
      fortuneDate,
      meaningText: meaning.text,
    }).catch(() => undefined);
  }, [age, count, fortuneDate, meaning.label, meaning.text, name, readingId, user, valid]);

  if (!valid) {
    return <Screen withHeader>{null}</Screen>;
  }

  return (
    <Screen withHeader>
      <View style={styles.heroCloud}>
        <Text style={styles.hearts}>♥ · ♥ · ♥</Text>
        <Text style={styles.forName}>{t('result.forName', { name })}</Text>
        <Text style={styles.lead}>{t('result.lead')}</Text>
      </View>

      <View style={[styles.main, landscape && styles.mainLandscape]}>
        <Card style={landscape ? styles.revealCardLandscape : styles.revealCard}>
          <Text style={styles.sparkle}>✦</Text>
          <Text style={styles.number}>{count}</Text>
          <Text style={styles.label}>{meaning.label}</Text>
          <View style={styles.divider}>
            <Text style={styles.dividerHeart}>♥</Text>
          </View>
          <Text style={styles.text}>{meaning.text}</Text>
          {extra ? <Text style={styles.extra}>{t('result.extra', { text: extra })}</Text> : null}
          <Text style={styles.heartsBottom}>♡  ♥  ♡</Text>
        </Card>

        <View style={landscape ? styles.sidePanel : undefined}>
          <View style={landscape ? styles.howCloudLandscape : styles.howCloud}>
            <Text style={styles.howTitle}>{t('result.howTitle')}</Text>
            <Text style={styles.howBody}>
              {reduced
                ? t('result.howBodyReduced', { left: remainingCount, sign: count })
                : t('result.howBodySimple', { left: remainingCount, sign: count })}
            </Text>
          </View>

          <View style={[styles.actions, landscape && styles.actionsLandscape]}>
            <Button
              title={t('result.again')}
              onPress={() => navigation.navigate('FortuneSetup')}
              style={landscape ? styles.actionBtn : styles.againBtn}
            />
            <Button
              title={t('result.home')}
              variant="secondary"
              onPress={() => navigation.popToTop()}
              style={landscape ? styles.actionBtn : styles.homeBtn}
            />
          </View>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroCloud: {
    backgroundColor: colors.primarySoft,
    borderRadius: radii.xl,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    alignItems: 'center',
    gap: 6,
  },
  hearts: {
    color: colors.primaryDark,
    letterSpacing: 4,
    fontSize: 14,
    opacity: 0.85,
  },
  forName: {
    ...typography.body,
    fontWeight: '700',
    color: colors.primaryDark,
    textAlign: 'center',
    fontSize: 18,
  },
  lead: {
    ...typography.subtitle,
    textAlign: 'center',
    color: colors.primaryDark,
    opacity: 0.85,
  },
  main: {},
  mainLandscape: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.lg,
  },
  sidePanel: {
    flex: 1,
    minWidth: 220,
  },
  revealCard: {
    alignItems: 'center',
    backgroundColor: '#FFF8FB',
    borderWidth: 1,
    borderColor: colors.primarySoft,
  },
  revealCardLandscape: {
    alignItems: 'center',
    backgroundColor: '#FFF8FB',
    borderWidth: 1,
    borderColor: colors.primarySoft,
    flex: 1.2,
  },
  sparkle: {
    color: colors.gold,
    fontSize: 18,
    marginBottom: 4,
  },
  number: {
    fontSize: 64,
    fontWeight: '800',
    color: colors.primary,
    textAlign: 'center',
  },
  label: {
    textAlign: 'center',
    fontSize: 24,
    fontWeight: '700',
    color: colors.primaryDark,
    marginTop: 4,
    marginBottom: 8,
  },
  divider: {
    marginBottom: 10,
  },
  dividerHeart: {
    color: colors.primary,
    fontSize: 14,
    textAlign: 'center',
  },
  text: {
    ...typography.body,
    textAlign: 'center',
  },
  extra: {
    marginTop: 14,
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
  howCloud: {
    marginTop: spacing.lg,
    backgroundColor: colors.goldSoft,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.gold,
    gap: 6,
  },
  howCloudLandscape: {
    marginTop: 0,
    backgroundColor: colors.goldSoft,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.gold,
    gap: 6,
  },
  howTitle: {
    ...typography.label,
    color: colors.primaryDark,
  },
  howBody: {
    ...typography.subtitle,
    color: colors.text,
    lineHeight: 22,
  },
  actions: {},
  actionsLandscape: {
    marginTop: spacing.md,
    gap: 10,
  },
  actionBtn: {
    marginTop: 0,
  },
  againBtn: {
    marginTop: spacing.lg,
  },
  homeBtn: {
    marginTop: 10,
  },
});
