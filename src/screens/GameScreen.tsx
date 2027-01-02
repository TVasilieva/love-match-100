import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AutoFillOverlay } from '../components/game/AutoFillOverlay';
import { GameSettingsSheet } from '../components/game/GameSettingsSheet';
import { NotEnoughCoinsModal } from '../components/shop/NotEnoughCoinsModal';
import { IconCoin } from '../components/shop/CoinArt';
import { CoinBalancePill } from '../components/shop/CoinBalancePill';
import { DigitBoard } from '../components/game/DigitBoard';
import { AppChoiceSheet } from '../components/ui/AppChoiceSheet';
import { AppModal } from '../components/ui/AppModal';
import { Button } from '../components/ui/Button';
import { IconButton } from '../components/ui/IconButton';
import {
  IconBack,
  IconEye,
  IconHelp,
  IconHint,
  IconMore,
  IconRedo,
  IconSettings,
  IconUndo,
} from '../components/ui/Icons';
import { useMusicActions } from '../context/MusicContext';
import { useWallet } from '../context/WalletContext';
import { usePrivacy } from '../context/PrivacyContext';
import { useFortuneGame } from '../engine/useFortuneGame';
import { useLandscape } from '../hooks/useLandscape';
import { COST_ALL, COST_HINT } from '../monetization/coins';
import {
  freeAutoStagesForWarmth,
  freeHintsForWarmth,
  ReadingWarmth,
  warmthForCompletedCount,
} from '../monetization/readingWarmth';
import { readGameParams } from '../navigation/routeParams';
import { ageYearsWord } from '../i18n/ageYears';
import { formatStoredDate } from '../utils/deviceDateTime';
import { AppStackParamList } from '../navigation/types';
import { useRedirectNotFoundWhen } from '../navigation/useRedirectNotFound';
import {
  clearGameDraft,
  GameDraft,
  loadGameDraft,
  peekGameDrafts,
  sameGameDraft,
  saveGameDraft,
} from '../storage/gameDraft';
import { createId } from '../storage/store';
import { colors, fontFamilies, museUsesRomanceFont, radii, spacing } from '../theme';
import { HoverPress, isHovered } from '../theme/press';
import { markBoardScrollCoachSeen, shouldShowBoardScrollCoach } from '../storage/tutorial';
import { createSerialQueue } from '../utils/serialQueue';
import { PartnerName } from '../components/ui/MaskedName';
import { displayPartnerName } from '../utils/maskName';

type Props = NativeStackScreenProps<AppStackParamList, 'Game'>;

function asStringLines(value: unknown, fallback: string[]): string[] {
  if (Array.isArray(value) && value.length > 0 && value.every((item) => typeof item === 'string')) {
    return value as string[];
  }
  return fallback;
}

function draftMatches(
  draft: GameDraft | null | undefined,
  name: string,
  age: number,
  birthDate: string,
) {
  return Boolean(draft && sameGameDraft(draft, { name, age, birthDate }) && draft.cells.length > 0);
}

export default function GameScreen({ navigation, route }: Props) {
  const { name, age, birthDate, completedFortunes, valid } = readGameParams(route.params);
  const readingWarmth = useMemo(
    () => warmthForCompletedCount(completedFortunes),
    [completedFortunes],
  );
  const { t, i18n } = useTranslation();
  const romanceMuseFont = museUsesRomanceFont(i18n.language);
  const museLines = useMemo(
    () =>
      asStringLines(i18n.t('game.muse', { returnObjects: true }), [
        t('game.museFallback'),
      ]),
    [i18n, t],
  );
  const { playKeyClick } = useMusicActions();
  const privacy = usePrivacy();
  const wallet = useWallet();
  const initialDraft = useMemo(() => {
    if (!valid) {
      return null;
    }
    const cached = peekGameDrafts();
    if (!cached) {
      return null;
    }
    const draft = cached.find((item) => draftMatches(item, name, age, birthDate));
    return draft ?? null;
  }, [age, birthDate, name, valid]);
  const game = useFortuneGame(
    initialDraft
      ? {
          name: initialDraft.name,
          age: initialDraft.age,
          birthDate: new Date(initialDraft.birthDate),
          cells: initialDraft.cells,
          stage: initialDraft.stage,
          columns: initialDraft.columns,
          nameWidth: initialDraft.nameWidth,
          sheetPairsStart: initialDraft.sheetPairsStart,
        }
      : undefined,
  );
  const museText = useMemo(() => {
    if (museLines.length === 0) {
      return t('game.museFallback');
    }
    const seed = game.sheetEpoch;
    const index = Math.abs((seed * 2654435761) % museLines.length);
    return museLines[index] ?? museLines[0];
  }, [game.sheetEpoch, museLines, t]);
  const landscape = useLandscape();
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [autoStarting, setAutoStarting] = useState(false);
  const autoRunLock = useRef(false);
  const [hintToken, setHintToken] = useState(0);
  const [hintCooldownUntil, setHintCooldownUntil] = useState(0);
  const [hintNow, setHintNow] = useState(() => Date.now());
  const [earlyNextOpen, setEarlyNextOpen] = useState(false);
  const [coinShortfall, setCoinShortfall] = useState<{ need: number; have: number } | null>(null);
  const [freeHints, setFreeHints] = useState(() =>
    typeof initialDraft?.freeHintsLeft === 'number'
      ? initialDraft.freeHintsLeft
      : freeHintsForWarmth(readingWarmth),
  );
  const [freeAutoStages, setFreeAutoStages] = useState(() =>
    typeof initialDraft?.freeAutoStagesLeft === 'number'
      ? initialDraft.freeAutoStagesLeft
      : freeAutoStagesForWarmth(readingWarmth),
  );
  const displayName = displayPartnerName(name, privacy.hidePartnerName);
  const nextPulse = useRef(new Animated.Value(1)).current;
  const nextPulseStyle = useMemo(() => ({ transform: [{ scale: nextPulse }] }), [nextPulse]);
  const hintLock = useRef(0);
  const hintOnCooldown = hintCooldownUntil > hintNow;
  const hintSecondsLeft = hintOnCooldown
    ? Math.max(1, Math.ceil((hintCooldownUntil - hintNow) / 1000))
    : 0;

  useEffect(() => {
    if (hintCooldownUntil <= Date.now()) {
      return undefined;
    }
    setHintNow(Date.now());
    const tick = setInterval(() => setHintNow(Date.now()), 250);
    const done = setTimeout(() => {
      setHintCooldownUntil(0);
      setHintNow(Date.now());
    }, Math.max(0, hintCooldownUntil - Date.now()) + 20);
    return () => {
      clearInterval(tick);
      clearTimeout(done);
    };
  }, [hintCooldownUntil]);
  const allowLeave = useRef(false);
  const started = useRef(Boolean(initialDraft));
  const [boardScrollCoach, setBoardScrollCoach] = useState(false);

  useEffect(() => {
    void shouldShowBoardScrollCoach().then(setBoardScrollCoach);
  }, []);
  const { setReadingStock } = wallet;
  useEffect(() => {
    setReadingStock(freeHints, freeAutoStages);
  }, [freeAutoStages, freeHints, setReadingStock]);
  useEffect(() => () => setReadingStock(0, 0), [setReadingStock]);
  const readingId = useRef(createId()).current;
  const enqueueDraft = useRef(createSerialQueue()).current;
  const freeHintsRef = useRef(freeHints);
  const freeAutoStagesRef = useRef(freeAutoStages);
  const setFreeHintsCount = (count: number) => {
    freeHintsRef.current = count;
    setFreeHints(count);
  };
  const setFreeAutoStagesCount = (count: number) => {
    freeAutoStagesRef.current = count;
    setFreeAutoStages(count);
  };
  const applyWarmthGrants = (warmth: ReadingWarmth) => {
    setFreeHintsCount(freeHintsForWarmth(warmth));
    setFreeAutoStagesCount(freeAutoStagesForWarmth(warmth));
  };
  const gameRef = useRef(game);
  gameRef.current = game;

  useRedirectNotFoundWhen(navigation, !valid);

  const persistDraft = useCallback(async () => {
    const current = gameRef.current;
    if (current.complete) {
      return;
    }
    const snap = current.getSnapshot();
    if (!snap.cells.length) {
      return;
    }
    await enqueueDraft(() =>
      saveGameDraft({
        name,
        age,
        birthDate,
        cells: snap.cells,
        stage: snap.stage,
        columns: snap.columns,
        nameWidth: snap.nameWidth,
        sheetPairsStart: game.sheetPairsStart,
        freeHintsLeft: freeHintsRef.current,
        freeAutoStagesLeft: freeAutoStagesRef.current,
        updatedAt: new Date().toISOString(),
      }),
    );
  }, [age, birthDate, enqueueDraft, game.sheetPairsStart, name]);

  useEffect(() => {
    if (!valid || started.current) {
      return;
    }
    started.current = true;
    (async () => {
      const draft = await loadGameDraft({ name, age, birthDate });
      if (draftMatches(draft, name, age, birthDate) && draft) {
        game.restore({
          name: draft.name,
          age: draft.age,
          birthDate: new Date(draft.birthDate),
          cells: draft.cells,
          stage: draft.stage,
          columns: draft.columns,
          nameWidth: draft.nameWidth,
          sheetPairsStart: draft.sheetPairsStart,
        });
        setFreeHintsCount(
          typeof draft.freeHintsLeft === 'number'
            ? draft.freeHintsLeft
            : freeHintsForWarmth(readingWarmth),
        );
        setFreeAutoStagesCount(
          typeof draft.freeAutoStagesLeft === 'number'
            ? draft.freeAutoStagesLeft
            : freeAutoStagesForWarmth(readingWarmth),
        );
        return;
      }
      applyWarmthGrants(readingWarmth);
      game.start({ name, age, birthDate: new Date(birthDate) });
    })();
  }, [age, birthDate, name, readingWarmth, valid]);

  useEffect(() => {
    if (!valid || game.complete || game.cells.length === 0) {
      return;
    }
    const timer = setTimeout(() => {
      void persistDraft();
    }, 400);
    return () => clearTimeout(timer);
  }, [game.cells, game.columns, game.complete, game.nameWidth, game.sheetPairsStart, game.stage, persistDraft, valid]);

  useEffect(() => {
    if (!game.complete || !valid) {
      return;
    }
    allowLeave.current = true;
    navigation.replace('Result', {
      name,
      age,
      remainingCount: game.remainingCount,
      fortuneDate: birthDate,
      readingId,
    });
    void enqueueDraft(() => clearGameDraft({ name, age, birthDate }));
  }, [age, birthDate, enqueueDraft, game.complete, game.remainingCount, name, navigation, readingId, valid]);

  const requestLeave = useCallback(() => {
    if (game.busy) {
      return;
    }
    setLeaveOpen(true);
  }, [game.busy]);

  useEffect(() => {
    if (!valid) {
      return;
    }
    const unsub = navigation.addListener('beforeRemove', (event) => {
      if (allowLeave.current || game.complete) {
        return;
      }
      event.preventDefault();
      requestLeave();
    });
    return unsub;
  }, [game.complete, navigation, requestLeave, valid]);

  useEffect(() => {
    if (!valid) {
      return undefined;
    }
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (allowLeave.current || game.complete) {
        return false;
      }
      requestLeave();
      return true;
    });
    return () => sub.remove();
  }, [game.complete, requestLeave, valid]);

  const confirmLeave = async () => {
    await persistDraft();
    allowLeave.current = true;
    setLeaveOpen(false);
    navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
  };

  const openMore = () => {
    if (game.busy) {
      return;
    }
    setMoreOpen(true);
  };

  const runAll = async () => {
    if (autoRunLock.current || game.busy || game.noMoves || game.remainingCount === 0) {
      return;
    }
    autoRunLock.current = true;
    setAutoStarting(true);
    try {
      if (freeAutoStagesRef.current > 0) {
        setFreeAutoStagesCount(freeAutoStagesRef.current - 1);
        await game.autoFillAll();
        return;
      }
      if (wallet.bonusAutos > 0) {
        const ok = await wallet.consumeBonusAuto();
        if (ok) {
          await game.autoFillAll();
        }
        return;
      }
      const paid = await wallet.spend(COST_ALL);
      if (!paid) {
        setCoinShortfall({ need: COST_ALL, have: wallet.coins });
        return;
      }
      await game.autoFillAll();
    } finally {
      autoRunLock.current = false;
      setAutoStarting(false);
    }
  };

  const showNextLine = game.noMoves || (game.cells.length > 0 && game.remainingCount === 0);
  const pairsCrossedOnSheet =
    game.sheetPairsStart > 0 && game.sheetPairsStart > game.matchesCount;
  const canEarlyNext =
    !showNextLine &&
    !game.busy &&
    game.cells.length > 0 &&
    pairsCrossedOnSheet &&
    game.matchesCount > 0 &&
    game.matchesCount <= 10;
  const movesLocked = showNextLine;

  useEffect(() => {
    if (!showNextLine) {
      nextPulse.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(nextPulse, {
          toValue: 1.06,
          duration: 520,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(nextPulse, {
          toValue: 1,
          duration: 520,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [nextPulse, showNextLine]);

  const hasSelection = game.cells.some((cell) => cell.selected && !cell.crossed);
  const hintsInStock = freeHints + wallet.bonusHints;

  const onHint = async () => {
    if (game.busy || hintOnCooldown) {
      return;
    }
    const now = Date.now();
    if (now - hintLock.current < 220) {
      return;
    }
    hintLock.current = now;
    if (movesLocked) {
      return;
    }
    const useFree = freeHintsRef.current > 0;
    const useBonus = !useFree && wallet.bonusHints > 0;
    const useCoins = !useFree && !useBonus;
    if (useCoins && !wallet.unlimited && wallet.coins < COST_HINT) {
      setCoinShortfall({ need: COST_HINT, have: wallet.coins });
      return;
    }
    const outcome = game.hint();
    if (outcome !== 'shown') {
      return;
    }
    setHintCooldownUntil(Date.now() + 3000);
    requestAnimationFrame(() => {
      setHintToken((value) => value + 1);
    });
    if (useFree) {
      setFreeHintsCount(freeHintsRef.current - 1);
      return;
    }
    if (useBonus) {
      await wallet.consumeBonusHint();
      return;
    }
    if (!wallet.unlimited) {
      const spent = await wallet.spend(COST_HINT);
      if (!spent) {
        setCoinShortfall({ need: COST_HINT, have: wallet.coins });
      }
    }
  };

  const onUndo = () => {
    game.undo();
  };

  const onCell = useCallback(
    (id: string) => {
      game.selectCell(id);
    },
    [game.selectCell],
  );

  const onNextLine = () => {
    setEarlyNextOpen(false);
    game.rewriteRemaining();
  };

  const onEarlyNextPress = () => {
    if (!canEarlyNext) {
      return;
    }
    setEarlyNextOpen(true);
  };

  const toolIconStyle = landscape ? styles.iconBtnLandscape : undefined;

  const toolButtons = (
      <View style={[styles.row, landscape && styles.rowLandscape]}>
        <IconButton
          variant="toolbar"
          accessibilityLabel={hasSelection ? t('game.undoSelection') : t('game.undo')}
          onPress={onUndo}
          disabled={!game.canUndo || game.busy}
          style={toolIconStyle}
        >
          <IconUndo size={landscape ? 20 : 22} color={colors.primaryDark} />
        </IconButton>
        <IconButton
          variant="toolbar"
          accessibilityLabel={t('game.redo')}
          onPress={game.redo}
          disabled={!game.canRedo || game.busy}
          style={toolIconStyle}
        >
          <IconRedo size={landscape ? 20 : 22} color={colors.primaryDark} />
        </IconButton>
        <View style={styles.hintWrap}>
          <IconButton
            variant="toolbar"
            accessibilityLabel={
              hintsInStock > 0
                ? t('coins.hintsStock', { count: hintsInStock })
                : t('coins.hintCost')
            }
            onPress={() => {
              void onHint();
            }}
            disabled={game.busy || hintOnCooldown || movesLocked}
            style={toolIconStyle}
          >
            {hintOnCooldown ? (
              <Text style={styles.hintCooldownText}>{`0:0${hintSecondsLeft}`}</Text>
            ) : (
              <IconHint size={landscape ? 20 : 22} color={colors.primaryDark} />
            )}
          </IconButton>
          <View
            pointerEvents="none"
            style={[
              styles.hintBadge,
              hintsInStock > 0 && hintsInStock >= 10 && styles.hintBadgeWide,
              hintsInStock <= 0 && !wallet.unlimited && styles.hintBadgePaid,
            ]}
          >
            {hintsInStock > 0 ? (
              <Text style={styles.hintBadgeText}>{hintsInStock}</Text>
            ) : wallet.unlimited ? (
              <Text style={styles.hintBadgeText}>{t('coins.unlimitedMark')}</Text>
            ) : (
              <IconCoin size={12} />
            )}
          </View>
        </View>
        <View style={[styles.autoWrap, landscape && styles.autoWrapLandscape]}>
          <Pressable
            onPress={() => {
              playKeyClick();
              void runAll();
            }}
            disabled={game.busy || movesLocked || autoStarting}
            accessibilityRole="button"
            accessibilityLabel={
              freeAutoStages > 0
                ? t('coins.autoFree', { count: freeAutoStages })
                : wallet.bonusAutos > 0
                  ? t('coins.autoBonus', { count: wallet.bonusAutos })
                  : t('game.autoMenu')
            }
            style={(state: HoverPress) => [
              styles.autoChip,
              landscape && styles.autoChipLandscape,
              (game.busy || movesLocked || autoStarting) && styles.iconBtnDisabled,
              isHovered(state) && !game.busy && !movesLocked && !autoStarting && styles.iconBtnHover,
            ]}
          >
            <Text style={[styles.autoChipText, landscape && styles.autoChipTextLandscape]}>
              {t('game.autoShort')}
            </Text>
          </Pressable>
          {freeAutoStages + wallet.bonusAutos > 0 ? (
            <View
              pointerEvents="none"
              style={styles.hintBadge}
            >
              <Text style={styles.hintBadgeText}>{freeAutoStages + wallet.bonusAutos}</Text>
            </View>
          ) : wallet.unlimited ? (
            <View pointerEvents="none" style={styles.hintBadge}>
              <Text style={styles.hintBadgeText}>{t('coins.unlimitedMark')}</Text>
            </View>
          ) : (
            <View pointerEvents="none" style={[styles.hintBadge, styles.hintBadgePaid]}>
              <IconCoin size={12} />
            </View>
          )}
        </View>
        <IconButton
          variant="toolbar"
          accessibilityLabel={t('game.more')}
          onPress={openMore}
          disabled={game.busy}
          style={toolIconStyle}
        >
          <IconMore size={landscape ? 20 : 22} color={colors.primaryDark} />
        </IconButton>
      </View>
  );

  const nextControls = showNextLine ? (
        <Animated.View style={[styles.nextHintWrap, nextPulseStyle]}>
          <Button
            title={t('game.nextLine')}
            onPress={onNextLine}
            disabled={game.busy}
            variant="gold"
            compact={landscape}
            style={[styles.nextBtn, styles.nextBtnInFrame, landscape && styles.nextBtnLandscape]}
          />
        </Animated.View>
      ) : canEarlyNext ? (
        <Button
          title={t('game.earlyNext')}
          onPress={onEarlyNextPress}
          disabled={game.busy}
          variant="secondary"
          compact
          style={[styles.nextBtn, landscape && styles.nextBtnLandscape]}
        />
      ) : null;

  const toolbar = (
    <View style={[styles.toolbar, landscape && styles.toolbarLandscape]}>
      {toolButtons}
      {!landscape ? nextControls : null}
    </View>
  );

  if (!valid || game.complete) {
    return null;
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right', 'bottom']}>
      <View style={[styles.body, landscape && styles.bodyLandscape]}>
        <View style={styles.main}>
          <View style={[styles.top, landscape && styles.topLandscape]}>
            <View style={styles.metaRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('game.leave')}
                hitSlop={6}
                onPress={() => {
                  playKeyClick();
                  requestLeave();
                }}
                style={(state: HoverPress) => [styles.metaEye, isHovered(state) && styles.metaEyeHover]}
              >
                <IconBack size={22} color={colors.primaryDark} />
              </Pressable>
              <View style={[styles.metaCloud, landscape && styles.metaCloudLandscape]}>
                <View style={styles.metaNameSlot}>
                  {privacy.hidePartnerName ? (
                    <PartnerName
                      name={name}
                      hidden
                      starSize={12}
                      starColor={colors.primaryDark}
                      style={styles.metaMasked}
                    />
                  ) : (
                    <Text style={styles.metaText} numberOfLines={1} ellipsizeMode="tail">
                      {displayName}
                    </Text>
                  )}
                  {landscape ? (
                    <Text style={styles.readingMetaInline} numberOfLines={1}>
                      {t('game.readingContext', {
                        age,
                        years: ageYearsWord(age, i18n.language, t('home.years')),
                        date: formatStoredDate(birthDate),
                      })}
                    </Text>
                  ) : null}
                </View>
                <View style={styles.metaTrail}>
                  <CoinBalancePill
                    size="sm"
                    label={wallet.unlimited ? t('coins.unlimitedMark') : String(wallet.coins)}
                    accessibilityLabel={t('coins.chip', {
                      count: wallet.unlimited ? t('coins.unlimitedMark') : wallet.coins,
                    })}
                    onPress={() => {
                      playKeyClick();
                      wallet.openShop();
                    }}
                    style={styles.coinChip}
                  />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={
                      privacy.hidePartnerName
                        ? t('privacy.showPartnerName')
                        : t('privacy.hidePartnerName')
                    }
                    hitSlop={8}
                    onPress={() => {
                      playKeyClick();
                      void privacy.setHidePartnerName(!privacy.hidePartnerName);
                    }}
                    style={(state: HoverPress) => [
                      styles.metaEye,
                      isHovered(state) && styles.metaEyeHover,
                    ]}
                  >
                    <IconEye
                      size={18}
                      color={colors.primaryDark}
                      off={privacy.hidePartnerName}
                    />
                  </Pressable>
                </View>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('game.help')}
                hitSlop={6}
                onPress={() => {
                  playKeyClick();
                  navigation.navigate('HowToPlay');
                }}
                style={(state: HoverPress) => [styles.metaEye, isHovered(state) && styles.metaEyeHover]}
              >
                <IconHelp size={20} color={colors.primaryDark} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('game.settings')}
                hitSlop={6}
                onPress={() => {
                  playKeyClick();
                  setSettingsOpen(true);
                }}
                style={(state: HoverPress) => [styles.metaEye, isHovered(state) && styles.metaEyeHover]}
              >
                <IconSettings size={20} color={colors.primaryDark} />
              </Pressable>
            </View>
            {landscape ? null : (
              <Text style={styles.readingMeta} accessibilityRole="text">
                {t('game.readingContext', {
                  age,
                  years: ageYearsWord(age, i18n.language, t('home.years')),
                  date: formatStoredDate(birthDate),
                })}
              </Text>
            )}
            {readingWarmth !== 'regular' ? (
              <View style={[styles.warmBanner, landscape && styles.warmBannerLandscape]}>
                <Text
                  style={[styles.warmBannerText, landscape && styles.warmBannerTextLandscape]}
                  numberOfLines={landscape ? 1 : undefined}
                >
                  {readingWarmth === 'first'
                    ? t('readingWarmth.bannerFirst')
                    : t('readingWarmth.bannerEarly')}
                </Text>
              </View>
            ) : null}
            {game.cells.length > 0 ? (
              <View style={styles.progressBlock}>
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${
                          game.matchesCount === 0
                            ? 100
                            : game.sheetPairsStart > 0
                              ? Math.max(
                                  0,
                                  Math.min(
                                    100,
                                    Math.round(
                                      ((game.sheetPairsStart - game.matchesCount) /
                                        game.sheetPairsStart) *
                                        100,
                                    ),
                                  ),
                                )
                              : 0
                        }%`,
                      },
                    ]}
                  />
                </View>
              </View>
            ) : null}
            <View style={[styles.captionSlot, landscape && styles.captionSlotLandscape]}>
              {showNextLine ? (
                <View style={[styles.doneBanner, landscape && styles.doneBannerLandscape]}>
                  <Text style={styles.doneTitle}>{t('game.rowDone')}</Text>
                </View>
              ) : (
                <Text
                  style={[styles.muse, romanceMuseFont && styles.museRomance]}
                  numberOfLines={landscape ? 1 : 2}
                >
                  {museText.replace(/[.。]+$/u, '')}
                  <Text style={[styles.museHeart, romanceMuseFont && styles.museHeartRomance]}>
                    {' '}
                    ♥
                  </Text>
                </Text>
              )}
            </View>
          </View>

          <View style={styles.boardArea}>
            <DigitBoard
              cells={game.cells}
              columns={game.columns}
              compact={landscape}
              interactive={!game.busy && !wallet.shopOpen}
              panZoomEnabled={!game.busy && !wallet.shopOpen}
              columnLetters={game.columnLetters}
              lettersHidden={privacy.hidePartnerName}
              hintToken={hintToken}
              coachScroll={boardScrollCoach && game.cells.length > 0}
              onCoachScrollDone={() => {
                setBoardScrollCoach(false);
                void markBoardScrollCoachSeen();
              }}
              onToggleLettersHidden={
                game.nameWidth
                  ? () => void privacy.setHidePartnerName(!privacy.hidePartnerName)
                  : undefined
              }
              onPress={onCell}
            />
          </View>
          {landscape && nextControls ? (
            <View style={styles.nextBarLandscape}>{nextControls}</View>
          ) : null}
        </View>

        {toolbar}
        <AutoFillOverlay
          visible={game.busy}
          progress={game.busyProgress}
          pairsDone={game.busyAutoPairsDone}
          pairsTotal={game.busyAutoPairsTotal}
        />
      </View>

      <AppChoiceSheet
        visible={moreOpen}
        title={t('game.more')}
        choices={[
          { id: 'clear', label: t('game.clear'), onPress: () => game.clearBoard() },
          { id: 'restart', label: t('game.restart'), onPress: () => setResetOpen(true) },
          { id: 'leave', label: t('game.leave'), onPress: () => setLeaveOpen(true), destructive: true },
        ]}
        onClose={() => setMoreOpen(false)}
      />
      <AppModal
        visible={leaveOpen}
        title={t('game.leaveTitle')}
        message={t('game.leaveBody')}
        onCancel={() => setLeaveOpen(false)}
        onConfirm={() => {
          void confirmLeave();
        }}
      />
      <AppModal
        visible={resetOpen}
        title={t('game.restartTitle')}
        message={t('game.restartBody')}
        onCancel={() => setResetOpen(false)}
        onConfirm={() => {
          setResetOpen(false);
          void enqueueDraft(() => clearGameDraft({ name, age, birthDate }));
          applyWarmthGrants(readingWarmth);
          game.start({ name, age, birthDate: new Date(birthDate) });
        }}
      />
      <AppModal
        visible={earlyNextOpen}
        compact
        title={t('game.earlyNextTitle')}
        message={t('game.earlyNextBody', { count: game.matchesCount })}
        confirmText={t('game.earlyNextConfirm')}
        cancelText={t('game.earlyNextStay')}
        onCancel={() => setEarlyNextOpen(false)}
        onConfirm={onNextLine}
      />
      <GameSettingsSheet
        visible={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
      <NotEnoughCoinsModal
        visible={Boolean(coinShortfall)}
        need={coinShortfall?.need ?? 0}
        have={coinShortfall?.have ?? 0}
        onBuy={() => {
          setCoinShortfall(null);
          wallet.openShop();
        }}
        onClose={() => setCoinShortfall(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  body: {
    flex: 1,
    position: 'relative',
  },
  bodyLandscape: {
    flexDirection: 'row',
  },
  main: {
    flex: 1,
    minWidth: 0,
  },
  boardArea: {
    flex: 1,
    minWidth: 0,
    minHeight: 0,
    position: 'relative',
  },
  top: {
    paddingHorizontal: spacing.md,
    paddingBottom: 8,
    gap: 8,
  },
  topLandscape: {
    paddingHorizontal: spacing.sm,
    paddingBottom: 2,
    gap: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  readingMeta: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    color: colors.textMuted,
    textAlign: 'left',
    paddingHorizontal: spacing.sm,
  },
  readingMetaInline: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '600',
    color: colors.textMuted,
  },
  metaCloud: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radii.pill,
    paddingLeft: 14,
    paddingRight: 6,
    paddingVertical: 6,
    gap: 6,
    minWidth: 0,
  },
  metaCloudLandscape: {
    paddingVertical: 3,
    paddingLeft: 12,
  },
  metaNameSlot: {
    flex: 1,
    minWidth: 0,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  metaMasked: {
    width: '100%',
  },
  metaText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  metaTrail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 0,
  },
  coinChip: {
    maxWidth: 96,
  },
  metaEye: {
    width: 34,
    height: 34,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaEyeHover: {
    backgroundColor: colors.surface,
  },
  warmBanner: {
    backgroundColor: colors.primarySoft,
    borderRadius: radii.md,
    paddingVertical: 6,
    paddingHorizontal: 10,
    marginHorizontal: 4,
  },
  warmBannerText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primaryDark,
    lineHeight: 18,
  },
  warmBannerLandscape: {
    paddingVertical: 2,
    paddingHorizontal: 8,
    marginHorizontal: 0,
  },
  warmBannerTextLandscape: {
    fontSize: 11,
    lineHeight: 14,
  },
  progressBlock: {
    paddingHorizontal: 4,
  },
  captionSlot: {
    minHeight: 46,
    justifyContent: 'center',
  },
  captionSlotLandscape: {
    minHeight: 0,
  },
  doneBannerLandscape: {
    paddingVertical: 4,
  },
  progressTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: colors.surfaceSoft,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: colors.primary,
  },
  muse: {
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '500',
    fontStyle: 'italic',
    color: colors.lilacDeep,
    textAlign: 'left',
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  museRomance: {
    fontFamily: fontFamilies.muse,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '400',
    fontStyle: 'normal',
    color: '#6B4F6A',
    letterSpacing: 0.25,
  },
  museHeart: {
    fontStyle: 'normal',
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
  museHeartRomance: {
    fontFamily: fontFamilies.muse,
    fontSize: 15,
    fontWeight: '400',
    color: colors.primary,
  },
  doneBanner: {
    backgroundColor: colors.goldSoft,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.gold,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  doneTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  toolbar: {
    gap: 8,
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    backgroundColor: colors.bg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  toolbarLandscape: {
    width: 64,
    borderTopWidth: 0,
    borderLeftWidth: 1,
    borderLeftColor: colors.border,
    justifyContent: 'center',
    paddingLeft: 6,
    paddingRight: 10,
    paddingTop: 8,
    paddingBottom: 8,
    overflow: 'visible',
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
  },
  rowLandscape: {
    flexDirection: 'column',
    flexWrap: 'nowrap',
    alignItems: 'center',
    gap: 6,
  },
  iconBtnLandscape: {
    width: 44,
    height: 44,
  },
  nextBarLandscape: {
    paddingHorizontal: spacing.sm,
    paddingTop: 4,
    paddingBottom: 4,
  },
  nextBtnLandscape: {
    minHeight: 40,
  },
  hintWrap: {
    position: 'relative',
  },
  hintCooldownText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primaryDark,
    fontVariant: ['tabular-nums'],
  },
  autoWrap: {
    position: 'relative',
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 72,
    height: 48,
  },
  autoWrapLandscape: {
    flexGrow: 0,
    flexShrink: 0,
    minWidth: 44,
    width: 44,
    height: 44,
  },
  hintBadgeWide: {
    minWidth: 24,
    paddingHorizontal: 4,
  },
  hintBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 3,
    borderRadius: radii.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hintBadgePaid: {
    backgroundColor: colors.primary,
  },
  hintBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  iconBtn: {
    width: 48,
    height: 48,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnHover: {
    backgroundColor: colors.buttonSecondaryFillHover,
  },
  iconBtnDisabled: {
    opacity: 0.4,
  },
  autoChip: {
    width: '100%',
    height: 48,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  autoChipLandscape: {
    height: 44,
    paddingHorizontal: 4,
  },
  autoChipText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  autoChipTextLandscape: {
    fontSize: 12,
  },
  nextBtn: {
    minHeight: 48,
  },
  nextBtnInFrame: {
    alignSelf: 'stretch',
    width: '100%',
    // Frame radius 22, border 2, gap 2: inner corners must be 18 or the gold ring looks uneven.
    borderRadius: radii.lg - 4,
    shadowOpacity: 0,
    elevation: 0,
  },
  nextHintWrap: {
    borderRadius: radii.lg,
    borderWidth: 2,
    borderColor: colors.gold,
    padding: 2,
    backgroundColor: colors.goldSoft,
  },
});
