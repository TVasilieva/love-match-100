import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { HistoryDetailModal } from '../components/home/HistoryDetailModal';
import { HomeEmptySection } from '../components/home/HomeEmptySection';
import { UserMenu } from '../components/home/UserMenu';
import { AskDisplayNameModal } from '../components/ui/AskDisplayNameModal';
import { Button } from '../components/ui/Button';
import { IconEdit, IconPlay } from '../components/ui/Icons';
import { MaskedName, PartnerName } from '../components/ui/MaskedName';
import { Screen } from '../components/ui/Screen';
import { useMusicActions } from '../context/MusicContext';
import { previewEmptyHomeSections } from '../monetization/coins';
import { useWallet } from '../context/WalletContext';
import { usePrivacy } from '../context/PrivacyContext';
import { useLandscape } from '../hooks/useLandscape';
import { AppStackParamList } from '../navigation/types';
import { getDisplayName, setDisplayName } from '../storage/displayName';
import { loadGameDraft, GameDraft } from '../storage/gameDraft';
import { AppModal } from '../components/ui/AppModal';
import {
  HISTORY_STORAGE_LIMIT,
  historyHomeInitialVisible,
  historyHomeLoadMoreStep,
  listHistory,
  listPeople,
  partnersHomeInitialVisible,
  partnersHomeLoadMoreStep,
} from '../storage/store';
import { leaveAppCompletely } from '../utils/exitApp';
import { shouldShowHowToPlay } from '../storage/tutorial';
import { FortuneRecord, SavedPerson } from '../storage/types';
import { colors, radii, spacing, typography } from '../theme';
import { HoverPress, isHovered } from '../theme/press';
import { needsDisplayName } from '../utils/displayName';
import { ageYearsWord } from '../i18n/ageYears';
import { fortuneMeaning } from '../i18n/fortuneCopy';
import { appVersionFooter } from '../utils/appVersion';
import { formatStoredDate, formatStoredDateTime } from '../utils/deviceDateTime';

type Props = NativeStackScreenProps<AppStackParamList, 'Home'>;

export default function HomeScreen({ navigation }: Props) {
  const { playKeyClick, shutdownForExit } = useMusicActions();
  const wallet = useWallet();
  const privacy = usePrivacy();
  const { t, i18n } = useTranslation();
  const landscape = useLandscape();
  const hideNames = privacy.hidePartnerName;
  const [people, setPeople] = useState<SavedPerson[]>([]);
  const [history, setHistory] = useState<FortuneRecord[]>([]);
  const [draft, setDraft] = useState<GameDraft | null>(null);
  const [selected, setSelected] = useState<FortuneRecord | null>(null);
  const [exitOpen, setExitOpen] = useState(false);
  const historyInitial = historyHomeInitialVisible();
  const historyLoadStep = historyHomeLoadMoreStep();
  const partnersInitial = partnersHomeInitialVisible();
  const partnersLoadStep = partnersHomeLoadMoreStep();
  const [historyVisibleCount, setHistoryVisibleCount] = useState(historyInitial);
  const [partnersVisibleCount, setPartnersVisibleCount] = useState(partnersInitial);
  const [displayName, setDisplayNameState] = useState('');
  const [nameReady, setNameReady] = useState(false);
  const askName = nameReady && needsDisplayName(displayName);
  const tutorialChecked = useRef(false);
  const guideAfterName = useRef(false);

  useFocusEffect(
    useCallback(() => {
      listPeople().then(setPeople);
      listHistory().then(setHistory);
      loadGameDraft().then(setDraft);
      getDisplayName()
        .then(setDisplayNameState)
        .finally(() => setNameReady(true));
    }, []),
  );

  useFocusEffect(
    useCallback(() => {
      const onBack = () => {
        setExitOpen(true);
        return true;
      };
      const sub = BackHandler.addEventListener('hardwareBackPress', onBack);
      return () => sub.remove();
    }, [shutdownForExit, t]),
  );

  useFocusEffect(
    useCallback(() => {
      if (!nameReady || tutorialChecked.current) {
        return;
      }
      if (askName) {
        guideAfterName.current = true;
        return;
      }
      let cancelled = false;
      const delay = guideAfterName.current ? 450 : 50;
      guideAfterName.current = false;
      const timer = setTimeout(() => {
        shouldShowHowToPlay().then((show) => {
          if (cancelled) {
            return;
          }
          tutorialChecked.current = true;
          if (show && navigation.isFocused()) {
            navigation.navigate('HowToPlay');
          }
        });
      }, delay);
      return () => {
        cancelled = true;
        clearTimeout(timer);
      };
    }, [askName, nameReady, navigation]),
  );

  const previewEmpty = previewEmptyHomeSections();
  const shownPeople = previewEmpty ? [] : people;
  const shownHistory = previewEmpty ? [] : history;
  useEffect(() => {
    setHistoryVisibleCount((count) =>
      Math.min(Math.max(count, historyInitial), shownHistory.length || historyInitial),
    );
  }, [shownHistory.length, historyInitial]);

  useEffect(() => {
    setPartnersVisibleCount((count) =>
      Math.min(Math.max(count, partnersInitial), shownPeople.length || partnersInitial),
    );
  }, [shownPeople.length, partnersInitial]);

  const visiblePeople = shownPeople.slice(0, partnersVisibleCount);
  const hasMorePeople = shownPeople.length > visiblePeople.length;
  const canCollapsePeople = partnersVisibleCount > partnersInitial;
  const showPartnersFooter = shownPeople.length > partnersInitial;
  const showHistoryListMeta = shownHistory.length > historyInitial;

  const visibleHistory = shownHistory.slice(0, historyVisibleCount);
  const hasMoreHistory = shownHistory.length > visibleHistory.length;
  const canCollapseHistory = historyVisibleCount > historyInitial;
  const historyAtStorageCap = shownHistory.length >= HISTORY_STORAGE_LIMIT;

  return (
    <Screen>
      <LinearGradient colors={[colors.bgWarm, colors.bg]} style={styles.hero}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.hello}>{t('home.hello')}</Text>
            <Text
              style={[styles.homeName, askName ? styles.homeNamePlaceholder : null]}
              numberOfLines={1}
              selectable={false}
              suppressHighlighting
              {...(Platform.OS === 'ios' ? { dataDetectorType: 'none' as const } : {})}
            >
              {askName ? t('askName.placeholder') : displayName}
            </Text>
          </View>
          <UserMenu
            userInitial={(askName ? '?' : displayName.trim()[0] || '?').toUpperCase()}
            coinLabel={wallet.unlimited ? t('coins.unlimitedMark') : String(wallet.coins)}
            onOpenProfile={() => navigation.navigate('Profile')}
            onOpenMusic={() => navigation.navigate('MusicSettings')}
            onOpenPrivacy={() => navigation.navigate('PrivacyPolicy')}
            onOpenHowTo={() => navigation.navigate('HowToPlay')}
            onOpenShop={wallet.openShop}
          />
        </View>
        <Text style={styles.heroText}>{t('home.blurb')}</Text>
      </LinearGradient>

      <View style={[styles.actions, landscape && styles.actionsLandscape]}>
        {draft ? (
          <Button
            title={
              hideNames
                ? t('home.continueFortuneLead')
                : t('home.continueFortune', { name: draft.name })
            }
            titleContent={
              hideNames ? (
                <View style={styles.continueHidden}>
                  <Text style={styles.continueHiddenText}>{t('home.continueFortuneLead')}</Text>
                  <MaskedName name={draft.name} size={15} color={colors.textOnPrimary} />
                </View>
              ) : undefined
            }
            onPress={() => {
              navigation.navigate('Game', {
                name: draft.name,
                age: draft.age,
                birthDate: draft.birthDate,
                completedFortunes: history.length,
              });
            }}
            style={landscape ? styles.actionBtn : styles.continueBtn}
          />
        ) : null}
        <Button
          title={t('home.newFortune')}
          onPress={() => navigation.navigate('FortuneSetup')}
          style={landscape ? styles.actionBtn : undefined}
        />
        <Button
          title={t('home.addPartner')}
          variant="secondary"
          onPress={() => navigation.navigate('PersonEditor')}
          style={landscape ? styles.actionBtn : styles.addPartnerBtn}
        />
      </View>

      <View style={[styles.columns, landscape && styles.columnsLandscape]}>
        <View style={[styles.column, landscape && styles.columnLandscape]}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionLabel}>{t('home.savedPartners')}</Text>
            {showPartnersFooter ? (
              <Text style={styles.sectionMeta}>
                {t('home.partnersVisibleCount', {
                  shown: visiblePeople.length,
                  total: shownPeople.length,
                })}
              </Text>
            ) : null}
          </View>
          {shownPeople.length === 0 ? (
            <HomeEmptySection
              icon={<Text style={styles.emptyIconHeart}>♥</Text>}
              title={t('home.emptyPartnersTitle')}
              body={t('home.emptyPartners')}
              actionLabel={t('home.addPartner')}
              onAction={() => navigation.navigate('PersonEditor')}
            />
          ) : (
            visiblePeople.map((person) => (
              <View key={person.id} style={styles.person}>
                <View style={styles.personMain}>
                  <PartnerName
                    name={person.name}
                    hidden={hideNames}
                    textStyle={styles.personName}
                    starSize={14}
                    starColor={colors.text}
                    maxVisibleStars={12}
                  />
                  <Text style={styles.personAge}>
                    {person.age} {ageYearsWord(person.age, i18n.language, t('home.years'))}
                  </Text>
                </View>
                <View style={styles.personActions}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('home.startForPerson')}
                    onPress={() => {
                      playKeyClick();
                      navigation.navigate('FortuneSetup', { personId: person.id });
                    }}
                    style={(state: HoverPress) => [
                      styles.iconBtn,
                      styles.iconBtnPrimary,
                      isHovered(state) && styles.iconBtnPrimaryHover,
                    ]}
                  >
                    <IconPlay size={20} color={colors.textOnPrimary} />
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('home.edit')}
                    onPress={() => {
                      playKeyClick();
                      navigation.navigate('PersonEditor', { personId: person.id });
                    }}
                    style={(state: HoverPress) => [
                      styles.iconBtn,
                      styles.iconBtnSecondary,
                      isHovered(state) && styles.iconBtnSecondaryHover,
                    ]}
                  >
                    <IconEdit size={20} color={colors.primaryDark} />
                  </Pressable>
                </View>
              </View>
            ))
          )}
          {showPartnersFooter && (hasMorePeople || canCollapsePeople) ? (
            <View style={styles.historyFooter}>
              {hasMorePeople ? (
                <Button
                  title={t('home.partnersShowMore')}
                  variant="secondary"
                  compact
                  onPress={() => {
                    playKeyClick();
                    setPartnersVisibleCount((n) =>
                      Math.min(shownPeople.length, n + partnersLoadStep),
                    );
                  }}
                  style={styles.historyMoreBtn}
                />
              ) : null}
              {canCollapsePeople ? (
                <Button
                  title={t('home.partnersShowLess')}
                  variant="ghost"
                  compact
                  onPress={() => {
                    playKeyClick();
                    setPartnersVisibleCount(partnersInitial);
                  }}
                  style={styles.historyMoreBtn}
                />
              ) : null}
            </View>
          ) : null}
        </View>

        <View style={[styles.column, landscape && styles.columnLandscape]}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.historyTitle, landscape && styles.historyTitleLandscape]}>
              {t('home.lastResults')}
            </Text>
            {showHistoryListMeta ? (
              <Text style={styles.sectionMeta}>
                {t('home.historyVisibleCount', {
                  shown: visibleHistory.length,
                  total: shownHistory.length,
                })}
              </Text>
            ) : null}
          </View>
          {shownHistory.length === 0 ? (
            <HomeEmptySection
              icon={<Text style={styles.emptyIconSpark}>✦</Text>}
              title={t('home.emptyHistoryTitle')}
              body={t('home.emptyHistory')}
            />
          ) : (
            visibleHistory.map((item) => {
              const resultLabel =
                typeof item.remainingCount === 'number'
                  ? fortuneMeaning(i18n.language, item.remainingCount).label
                  : item.label;
              const fortuneOn = item.fortuneDate
                ? t('home.historyForDate', { date: formatStoredDate(item.fortuneDate) })
                : null;
              return (
              <View key={item.id} style={styles.historyItem}>
                <View style={styles.historyCard}>
                  <Pressable
                    onPress={() => {
                      playKeyClick();
                      setSelected(item);
                    }}
                    style={(state: HoverPress) => [
                      styles.historyCardBody,
                      isHovered(state) && styles.historyHover,
                    ]}
                  >
                    <View style={styles.historyName}>
                      <PartnerName
                        name={item.personName}
                        hidden={hideNames}
                        textStyle={styles.historyPerson}
                        starSize={16}
                        starColor={colors.text}
                      />
                      {item.personAge != null && !hideNames ? (
                        <Text style={styles.historyPersonMeta}>
                          {item.personAge}{' '}
                          {ageYearsWord(item.personAge, i18n.language, t('home.years'))}
                        </Text>
                      ) : null}
                    </View>
                    <Text style={styles.historyLabel} numberOfLines={2}>
                      {resultLabel}
                    </Text>
                    {fortuneOn ? (
                      <Text style={styles.historyMeta}>{fortuneOn}</Text>
                    ) : null}
                    <Text style={styles.historyMeta}>
                      {t('home.historyCompletedAt', {
                        date: formatStoredDateTime(item.createdAt),
                      })}
                    </Text>
                  </Pressable>
                  {item.personAge != null ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t('home.repeatFortune')}
                      onPress={() => {
                        playKeyClick();
                        navigation.navigate('FortuneSetup', {
                          presetName: item.personName,
                          presetAge: item.personAge,
                        });
                      }}
                      style={(state: HoverPress) => [
                        styles.historyPlayInCard,
                        isHovered(state) && styles.iconBtnPrimaryHover,
                      ]}
                    >
                      <IconPlay size={20} color={colors.textOnPrimary} />
                    </Pressable>
                  ) : null}
                </View>
              </View>
              );
            })
          )}
          {hasMoreHistory || canCollapseHistory || historyAtStorageCap ? (
            <View style={styles.historyFooter}>
              {hasMoreHistory ? (
                <Button
                  title={t('home.historyShowMore')}
                  variant="secondary"
                  compact
                  onPress={() => {
                    playKeyClick();
                    setHistoryVisibleCount((n) =>
                      Math.min(shownHistory.length, n + historyLoadStep),
                    );
                  }}
                  style={styles.historyMoreBtn}
                />
              ) : null}
              {canCollapseHistory ? (
                <Button
                  title={t('home.historyShowLess')}
                  variant="ghost"
                  compact
                  onPress={() => {
                    playKeyClick();
                    setHistoryVisibleCount(historyInitial);
                  }}
                  style={styles.historyMoreBtn}
                />
              ) : null}
              {historyAtStorageCap ? (
                <Text style={styles.historyCapHint}>
                  {t('home.historyStorageCap', { limit: HISTORY_STORAGE_LIMIT })}
                </Text>
              ) : null}
            </View>
          ) : null}
        </View>
      </View>

      <Text style={styles.versionFoot}>{appVersionFooter()}</Text>

      <AppModal
        visible={exitOpen}
        title={t('app.exitTitle')}
        message={t('app.exitBody')}
        confirmText={t('app.exitYes')}
        onCancel={() => setExitOpen(false)}
        onConfirm={() => {
          setExitOpen(false);
          void leaveAppCompletely(shutdownForExit);
        }}
      />
      <HistoryDetailModal
        record={selected}
        hideNames={hideNames}
        onClose={() => setSelected(null)}
      />
      <AskDisplayNameModal
        variant="welcome"
        visible={askName}
        initialName=""
        onSave={async (nextName) => {
          await setDisplayName(nextName);
          setDisplayNameState(nextName);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: radii.xl,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  headerText: {
    flex: 1,
    minWidth: 0,
  },
  versionFoot: {
    marginTop: 'auto',
    paddingTop: spacing.xl,
    marginBottom: spacing.sm,
    textAlign: 'center',
    fontSize: 11,
    lineHeight: 14,
    color: colors.textMuted,
    opacity: 0.85,
  },
  hello: {
    ...typography.label,
  },
  homeName: {
    ...typography.title,
    fontSize: 22,
    lineHeight: 28,
    textDecorationLine: 'none',
  },
  homeNamePlaceholder: {
    color: colors.textMuted,
    fontWeight: '500',
  },
  heroText: {
    ...typography.subtitle,
    marginTop: spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  sectionLabel: {
    ...typography.label,
  },
  sectionMeta: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.textMuted,
  },
  emptyIconHeart: {
    color: colors.primary,
    fontSize: 22,
    lineHeight: 26,
  },
  emptyIconSpark: {
    color: colors.primaryDark,
    fontSize: 20,
    lineHeight: 24,
    opacity: 0.85,
  },
  personAge: {
    ...typography.subtitle,
  },
  actions: {
    marginBottom: spacing.lg,
  },
  actionsLandscape: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    alignItems: 'stretch',
  },
  actionBtn: {
    flexGrow: 1,
    minWidth: 180,
    marginTop: 0,
    marginBottom: 0,
  },
  continueBtn: {
    marginBottom: 10,
  },
  addPartnerBtn: {
    marginTop: 10,
    marginBottom: 0,
  },
  columns: {
    gap: 0,
  },
  columnsLandscape: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.lg,
  },
  column: {
    minWidth: 0,
  },
  columnLandscape: {
    flex: 1,
  },
  historyTitle: {
    ...typography.label,
    marginTop: spacing.lg,
  },
  historyTitleLandscape: {
    marginTop: 0,
  },
  block: { marginTop: 8 },
  person: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: 14,
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  personMain: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  personName: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
  },
  historyName: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 2,
  },
  continueHidden: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 8,
  },
  continueHiddenText: {
    ...typography.button,
    color: colors.textOnPrimary,
  },
  personActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnPrimary: {
    backgroundColor: colors.primary,
  },
  iconBtnPrimaryHover: {
    backgroundColor: colors.primaryDark,
  },
  iconBtnSecondary: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  iconBtnSecondaryHover: {
    backgroundColor: colors.buttonSecondaryFillHover,
  },
  historyItem: {
    marginTop: 8,
  },
  historyCard: {
    flexDirection: 'row',
    alignItems: 'stretch',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  historyCardBody: {
    flex: 1,
    minWidth: 0,
    padding: 14,
    gap: 4,
  },
  historyPlayInCard: {
    width: 52,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderLeftWidth: 1,
    borderLeftColor: colors.primarySoft,
  },
  historyHover: {
    backgroundColor: colors.goldSoft,
  },
  historyPerson: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  historyPersonMeta: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  historyLabel: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
    color: colors.primaryDark,
  },
  historyFooter: {
    marginTop: spacing.sm,
    gap: 8,
    alignItems: 'flex-start',
  },
  historyMoreBtn: {
    alignSelf: 'stretch',
  },
  historyCapHint: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.textMuted,
  },
  historyMeta: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.textMuted,
  },
});
