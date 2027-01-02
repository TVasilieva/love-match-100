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
import { IconClose, IconEdit, IconPlay } from '../components/ui/Icons';
import { PartnerName } from '../components/ui/MaskedName';
import { Screen } from '../components/ui/Screen';
import { useMusicActions } from '../context/MusicContext';
import { previewEmptyHomeSections } from '../monetization/coins';
import { useDailyStreak, useDailyStreakHomePrompt } from '../context/DailyStreakContext';
import { useWallet } from '../context/WalletContext';
import { usePrivacy } from '../context/PrivacyContext';
import { useLandscape } from '../hooks/useLandscape';
import { AppStackParamList } from '../navigation/types';
import { getDisplayName, setDisplayName } from '../storage/displayName';
import {
  ACTIVE_FORTUNES_HOME_INITIAL,
  ACTIVE_FORTUNES_HOME_LOAD_MORE,
  clearGameDraft,
  GameDraft,
  listGameDrafts,
} from '../storage/gameDraft';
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
  const dailyStreak = useDailyStreak();
  const privacy = usePrivacy();
  const { t, i18n } = useTranslation();
  const landscape = useLandscape();
  const hideNames = privacy.hidePartnerName;
  const [people, setPeople] = useState<SavedPerson[]>([]);
  const [history, setHistory] = useState<FortuneRecord[]>([]);
  const [drafts, setDrafts] = useState<GameDraft[]>([]);
  const [selected, setSelected] = useState<FortuneRecord | null>(null);
  const [discardDraft, setDiscardDraft] = useState<GameDraft | null>(null);
  const [exitOpen, setExitOpen] = useState(false);
  const historyInitial = historyHomeInitialVisible();
  const historyLoadStep = historyHomeLoadMoreStep();
  const partnersInitial = partnersHomeInitialVisible();
  const partnersLoadStep = partnersHomeLoadMoreStep();
  const [historyVisibleCount, setHistoryVisibleCount] = useState(historyInitial);
  const [partnersVisibleCount, setPartnersVisibleCount] = useState(partnersInitial);
  const [draftsVisibleCount, setDraftsVisibleCount] = useState(ACTIVE_FORTUNES_HOME_INITIAL);
  const [displayName, setDisplayNameState] = useState('');
  const [nameReady, setNameReady] = useState(false);
  const askName = nameReady && needsDisplayName(displayName);
  useDailyStreakHomePrompt(nameReady && !askName);
  const tutorialChecked = useRef(false);
  const guideAfterName = useRef(false);

  useFocusEffect(
    useCallback(() => {
      listPeople().then(setPeople);
      listHistory().then(setHistory);
      listGameDrafts().then(setDrafts);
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
  const shownDrafts = previewEmpty ? [] : drafts;
  const hasDrafts = shownDrafts.length > 0;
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

  useEffect(() => {
    setDraftsVisibleCount((count) =>
      Math.min(
        Math.max(count, ACTIVE_FORTUNES_HOME_INITIAL),
        shownDrafts.length || ACTIVE_FORTUNES_HOME_INITIAL,
      ),
    );
  }, [shownDrafts.length]);

  const visibleDrafts = shownDrafts.slice(0, draftsVisibleCount);
  const hasMoreDrafts = shownDrafts.length > visibleDrafts.length;
  const canCollapseDrafts = draftsVisibleCount > ACTIVE_FORTUNES_HOME_INITIAL;
  const showDraftsFooter = shownDrafts.length > ACTIVE_FORTUNES_HOME_INITIAL;

  const openDraft = (item: GameDraft) => {
    navigation.navigate('Game', {
      name: item.name,
      age: item.age,
      birthDate: item.birthDate,
      completedFortunes: history.length,
    });
  };

  const visiblePeople = shownPeople.slice(0, partnersVisibleCount);
  const hasMorePeople = shownPeople.length > visiblePeople.length;
  const canCollapsePeople = partnersVisibleCount > partnersInitial;
  const showPartnersFooter = shownPeople.length > partnersInitial;
  const showHistoryListMeta = shownHistory.length > historyInitial;

  const visibleHistory = shownHistory.slice(0, historyVisibleCount);
  const hasMoreHistory = shownHistory.length > visibleHistory.length;
  const canCollapseHistory = historyVisibleCount > historyInitial;
  const historyAtStorageCap = shownHistory.length >= HISTORY_STORAGE_LIMIT;

  const actionButtons = (
    <View style={[styles.actions, landscape && styles.actionsLandscape]}>
      <Button
        title={t('home.newFortune')}
        compact={landscape}
        onPress={() => navigation.navigate('FortuneSetup')}
        style={landscape ? styles.actionBtn : undefined}
      />
      <Button
        title={t('home.addPartner')}
        variant="secondary"
        compact={landscape}
        onPress={() => navigation.navigate('PersonEditor')}
        style={landscape ? styles.actionBtn : styles.addPartnerBtn}
      />
    </View>
  );

  const draftsBlock = hasDrafts ? (
    <View style={[styles.activeBlock, landscape && styles.activeBlockLandscape]}>
      <View style={styles.sectionHeader}>
        <Text style={[styles.activeTitle, landscape && styles.activeTitleLandscape]}>
          {t('home.activeFortunes')}
        </Text>
        {showDraftsFooter ? (
          <Text style={styles.sectionMeta}>
            {t('home.activeFortunesVisibleCount', {
              shown: visibleDrafts.length,
              total: shownDrafts.length,
            })}
          </Text>
        ) : null}
      </View>
      {visibleDrafts.map((item) => (
        <View key={`${item.name}|${item.age}|${item.birthDate}`} style={styles.historyItem}>
          <View style={[styles.historyCard, styles.activeCard]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                hideNames
                  ? t('home.continueFortuneLead')
                  : t('home.continueFortune', { name: item.name })
              }
              onPress={() => {
                playKeyClick();
                openDraft(item);
              }}
              style={(state: HoverPress) => [
                styles.historyCardBody,
                landscape && styles.historyCardBodyLandscape,
                isHovered(state) && styles.historyHover,
              ]}
            >
              <View style={styles.historyName}>
                <PartnerName
                  name={item.name}
                  hidden={hideNames}
                  textStyle={styles.historyPerson}
                  starSize={16}
                  starColor={colors.text}
                  style={styles.historyMasked}
                  numberOfLines={1}
                />
                {!hideNames ? (
                  <Text style={styles.historyPersonMeta}>
                    {item.age} {ageYearsWord(item.age, i18n.language, t('home.years'))}
                  </Text>
                ) : null}
              </View>
              <Text style={styles.historyMeta} numberOfLines={2}>
                {t('home.historyForDate', { date: formatStoredDate(item.birthDate) })}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('home.discardFortune')}
              onPress={() => {
                playKeyClick();
                setDiscardDraft(item);
              }}
              style={(state: HoverPress) => [
                styles.activeDiscard,
                isHovered(state) && styles.iconBtnSecondaryHover,
              ]}
            >
              <IconClose size={18} color={colors.primaryDark} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('home.continueFortuneLead')}
              onPress={() => {
                playKeyClick();
                openDraft(item);
              }}
              style={(state: HoverPress) => [
                styles.historyPlayInCard,
                isHovered(state) && styles.iconBtnPrimaryHover,
              ]}
            >
              <IconPlay size={20} color={colors.textOnPrimary} />
            </Pressable>
          </View>
        </View>
      ))}
      {showDraftsFooter && (hasMoreDrafts || canCollapseDrafts) ? (
        <View style={styles.historyFooter}>
          {hasMoreDrafts ? (
            <Button
              title={t('home.activeFortunesShowMore')}
              variant="secondary"
              compact
              onPress={() => {
                playKeyClick();
                setDraftsVisibleCount((n) =>
                  Math.min(shownDrafts.length, n + ACTIVE_FORTUNES_HOME_LOAD_MORE),
                );
              }}
              style={styles.historyMoreBtn}
            />
          ) : null}
          {canCollapseDrafts ? (
            <Button
              title={t('home.activeFortunesShowLess')}
              variant="ghost"
              compact
              onPress={() => {
                playKeyClick();
                setDraftsVisibleCount(ACTIVE_FORTUNES_HOME_INITIAL);
              }}
              style={styles.historyMoreBtn}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  ) : null;

  return (
    <Screen>
      <LinearGradient
        colors={[colors.bgWarm, colors.bg]}
        style={[styles.hero, landscape && styles.heroLandscape]}
      >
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
            dailyStreakReady={dailyStreak.canClaim}
            onOpenDailyStreak={dailyStreak.openModal}
            onOpenProfile={() => navigation.navigate('Profile')}
            onOpenMusic={() => navigation.navigate('MusicSettings')}
            onOpenPrivacy={() => navigation.navigate('PrivacyPolicy')}
            onOpenHowTo={() => navigation.navigate('HowToPlay')}
            onOpenShop={wallet.openShop}
          />
        </View>
        <View style={landscape ? styles.heroBottomLandscape : undefined}>
          <Text
            style={[styles.heroText, landscape && styles.heroTextLandscape]}
            numberOfLines={landscape ? 1 : undefined}
          >
            {t('home.blurb')}
          </Text>
          {landscape ? actionButtons : null}
        </View>
      </LinearGradient>

      {landscape ? null : draftsBlock}
      {landscape ? null : actionButtons}

      <View style={[styles.columns, landscape && styles.columnsLandscape]}>
        <View
          style={[
            styles.column,
            landscape && styles.columnLandscape,
            landscape && styles.columnLeadLandscape,
            landscape && hasDrafts && styles.columnLeadWithDraftsLandscape,
          ]}
        >
          {landscape ? draftsBlock : null}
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
              <View
                key={person.id}
                style={[styles.person, landscape && styles.personLandscape]}
              >
                <View style={styles.personMain}>
                  <PartnerName
                    name={person.name}
                    hidden={hideNames}
                    textStyle={styles.personName}
                    starSize={14}
                    starColor={colors.text}
                    style={landscape ? styles.personMaskedLandscape : styles.personMasked}
                    numberOfLines={1}
                  />
                  <Text style={styles.personAge} numberOfLines={1}>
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
                      landscape && styles.historyCardBodyLandscape,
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
                        style={styles.historyMasked}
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
                    <Text style={styles.historyMeta} numberOfLines={2}>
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

      <Text style={[styles.versionFoot, landscape && styles.versionFootLandscape]}>
        {appVersionFooter()}
      </Text>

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
      <AppModal
        visible={Boolean(discardDraft)}
        title={t('home.discardFortuneTitle')}
        message={t('home.discardFortuneBody')}
        confirmText={t('home.discardFortune')}
        onCancel={() => setDiscardDraft(null)}
        onConfirm={() => {
          const item = discardDraft;
          setDiscardDraft(null);
          if (!item) {
            return;
          }
          void clearGameDraft(item).then(() => listGameDrafts().then(setDrafts));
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
  heroLandscape: {
    marginBottom: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    gap: 6,
    minWidth: 0,
    maxWidth: '100%',
  },
  heroBottomLandscape: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    minWidth: 0,
    maxWidth: '100%',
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
  versionFootLandscape: {
    paddingTop: spacing.md,
    marginBottom: 0,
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
  heroTextLandscape: {
    flex: 1,
    minWidth: 0,
    marginTop: 0,
    fontSize: 14,
    lineHeight: 18,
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
    flexWrap: 'nowrap',
    flexShrink: 0,
    gap: 8,
    alignItems: 'center',
    marginTop: 0,
    marginBottom: 0,
  },
  actionBtn: {
    flexGrow: 0,
    flexShrink: 0,
    alignSelf: 'center',
    marginTop: 0,
    marginBottom: 0,
    paddingHorizontal: 14,
  },
  activeBlock: {
    marginBottom: spacing.lg,
    backgroundColor: colors.goldSoft,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.gold,
    padding: spacing.md,
    minWidth: 0,
    maxWidth: '100%',
    overflow: 'hidden',
  },
  activeBlockLandscape: {
    marginBottom: spacing.sm,
    padding: spacing.sm,
    minWidth: '100%',
    alignSelf: 'stretch',
  },
  activeTitle: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700',
    color: colors.text,
  },
  activeTitleLandscape: {
    fontSize: 15,
    lineHeight: 20,
  },
  activeCard: {
    backgroundColor: colors.surface,
    borderColor: colors.primary,
    borderWidth: 1.5,
  },
  activeDiscard: {
    width: 44,
    flexGrow: 0,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderLeftWidth: 1,
    borderLeftColor: colors.border,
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
    gap: spacing.md,
    width: '100%',
    maxWidth: '100%',
    minWidth: 0,
  },
  column: {
    minWidth: 0,
  },
  columnLandscape: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    maxWidth: '100%',
  },
  columnLeadLandscape: {
    gap: spacing.sm,
  },
  columnLeadWithDraftsLandscape: {
    minWidth: 300,
    flexBasis: 'auto',
    flexGrow: 1,
    flexShrink: 1,
    maxWidth: '52%',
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
    minWidth: 0,
    maxWidth: '100%',
  },
  personLandscape: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 8,
  },
  personMain: {
    flex: 1,
    minWidth: 0,
    gap: 2,
    overflow: 'hidden',
  },
  personName: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
  },
  personMasked: {
    width: '100%',
  },
  personMaskedLandscape: {
    width: '100%',
    maxWidth: '100%',
    minWidth: 0,
    overflow: 'hidden',
  },
  historyName: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 2,
    minWidth: 0,
    maxWidth: '100%',
  },
  historyMasked: {
    flex: 1,
    width: undefined,
    minWidth: 0,
    maxWidth: '100%',
    overflow: 'hidden',
  },
  personActions: {
    flexDirection: 'row',
    flexShrink: 0,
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
    minWidth: 0,
    maxWidth: '100%',
  },
  historyCard: {
    flexDirection: 'row',
    alignItems: 'stretch',
    width: '100%',
    minWidth: 0,
    maxWidth: '100%',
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
  historyCardBodyLandscape: {
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  historyPlayInCard: {
    width: 52,
    flexGrow: 0,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderLeftWidth: 1,
    borderLeftColor: colors.primarySoft,
  },
  historyHover: {
    backgroundColor: colors.bgWarm,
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
