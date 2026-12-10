import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionSheetIOS,
  Alert,
  Animated,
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
import { AutoFillSheet } from '../components/shop/AutoFillSheet';
import { IconCoin } from '../components/shop/CoinArt';
import { CoinBalancePill } from '../components/shop/CoinBalancePill';
import { DigitBoard } from '../components/game/DigitBoard';
import { AppModal } from '../components/ui/AppModal';
import { Button } from '../components/ui/Button';
import { IconButton } from '../components/ui/IconButton';
import { IconEye, IconForward, IconHint, IconMore, IconUndo } from '../components/ui/Icons';
import { useMusic } from '../context/MusicContext';
import { useWallet } from '../context/WalletContext';
import { usePrivacy } from '../context/PrivacyContext';
import { useFortuneGame } from '../engine/useFortuneGame';
import { useLandscape } from '../hooks/useLandscape';
import { COST_ALL, COST_HINT, FREE_HINTS_PER_READING } from '../monetization/coins';
import { readGameParams } from '../navigation/routeParams';
import { AppStackParamList } from '../navigation/types';
import { useRedirectNotFoundWhen } from '../navigation/useRedirectNotFound';
import { clearGameDraft, loadGameDraft, saveGameDraft } from '../storage/gameDraft';
import { createId } from '../storage/store';
import { colors, radii, spacing, typography } from '../theme';
import { HoverPress, isHovered } from '../theme/press';
import { createSerialQueue } from '../utils/serialQueue';
import { displayPartnerName } from '../utils/maskName';

type Props = NativeStackScreenProps<AppStackParamList, 'Game'>;

function draftMatches(
  draft: Awaited<ReturnType<typeof loadGameDraft>>,
  name: string,
  age: number,
  birthDate: string,
) {
  return Boolean(
    draft &&
      draft.name === name &&
      draft.age === age &&
      draft.birthDate === birthDate &&
      draft.cells.length > 0,
  );
}

export default function GameScreen({ navigation, route }: Props) {
  const { name, age, birthDate, valid } = readGameParams(route.params);
  const { t } = useTranslation();
  const { playKeyClick } = useMusic();
  const privacy = usePrivacy();
  const wallet = useWallet();
  const game = useFortuneGame();
  const landscape = useLandscape();
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [highlightNext, setHighlightNext] = useState(false);
  const [noPartnerHint, setNoPartnerHint] = useState(false);
  const [autoOpen, setAutoOpen] = useState(false);
  const [freeHints, setFreeHints] = useState(FREE_HINTS_PER_READING);
  const displayName = displayPartnerName(name, privacy.hidePartnerName);
  const nextPulse = useRef(new Animated.Value(1)).current;
  const nextPulseStyle = useMemo(() => ({ transform: [{ scale: nextPulse }] }), [nextPulse]);
  const allowLeave = useRef(false);
  const started = useRef(false);
  const readingId = useRef(createId()).current;
  const enqueueDraft = useRef(createSerialQueue()).current;
  const freeHintsRef = useRef(FREE_HINTS_PER_READING);
  const setFreeHintsCount = (count: number) => {
    freeHintsRef.current = count;
    setFreeHints(count);
  };
  const gameRef = useRef(game);
  gameRef.current = game;

  useRedirectNotFoundWhen(navigation, !valid);

  // Pick once per stage so the cloud height stays stable while crossing pairs.
  const warmLine = useMemo(() => {
    const list = t('warmPhrases', { returnObjects: true }) as string[];
    if (!Array.isArray(list) || list.length === 0) {
      return '';
    }
    return list[Math.floor(Math.random() * list.length)];
  }, [game.stage, t]);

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
        freeHintsLeft: freeHintsRef.current,
        updatedAt: new Date().toISOString(),
      }),
    );
  }, [age, birthDate, enqueueDraft, name]);

  useEffect(() => {
    if (!valid || started.current) {
      return;
    }
    started.current = true;
    (async () => {
      const draft = await loadGameDraft();
      if (draftMatches(draft, name, age, birthDate) && draft) {
        game.restore({
          name: draft.name,
          age: draft.age,
          birthDate: new Date(draft.birthDate),
          cells: draft.cells,
          stage: draft.stage,
          columns: draft.columns,
          nameWidth: draft.nameWidth,
        });
        setFreeHintsCount(
          typeof draft.freeHintsLeft === 'number' ? draft.freeHintsLeft : FREE_HINTS_PER_READING,
        );
        return;
      }
      setFreeHintsCount(FREE_HINTS_PER_READING);
      game.start({ name, age, birthDate: new Date(birthDate) });
    })();
  }, [age, birthDate, name, valid]);

  useEffect(() => {
    if (!valid || game.complete || game.cells.length === 0) {
      return;
    }
    void persistDraft();
  }, [game.cells, game.columns, game.complete, game.nameWidth, game.stage, persistDraft, valid]);

  useEffect(() => {
    if (!game.complete || !valid) {
      return;
    }
    allowLeave.current = true;
    let cancelled = false;
    enqueueDraft(() => clearGameDraft()).finally(() => {
      if (cancelled) {
        return;
      }
      navigation.replace('Result', {
        name,
        age,
        remainingCount: game.remainingCount,
        fortuneDate: birthDate,
        readingId,
      });
    });
    return () => {
      cancelled = true;
    };
  }, [age, birthDate, enqueueDraft, game.complete, game.remainingCount, name, navigation, readingId, valid]);

  useEffect(() => {
    if (!valid) {
      return;
    }
    const unsub = navigation.addListener('beforeRemove', (event) => {
      if (allowLeave.current || game.complete) {
        return;
      }
      event.preventDefault();
      setLeaveOpen(true);
    });
    return unsub;
  }, [game.complete, navigation, valid]);

  const confirmLeave = async () => {
    await persistDraft();
    allowLeave.current = true;
    setLeaveOpen(false);
    navigation.goBack();
  };

  const openMore = () => {
    if (game.busy) {
      return;
    }
    const options = [t('game.clear'), t('game.restart'), t('game.leave'), t('common.cancel')];
    const cancel = options.length - 1;
    const leave = 2;
    const handlers = [game.clearBoard, () => setResetOpen(true), () => setLeaveOpen(true)];

    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options, cancelButtonIndex: cancel, destructiveButtonIndex: leave },
        (index) => {
          if (index >= 0 && index < handlers.length) {
            handlers[index]();
          }
        },
      );
      return;
    }
    Alert.alert(t('game.more'), undefined, [
      { text: t('game.clear'), onPress: game.clearBoard },
      { text: t('game.restart'), onPress: () => setResetOpen(true) },
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('game.leave'), style: 'destructive', onPress: () => setLeaveOpen(true) },
    ]);
  };

  const openAuto = () => {
    if (game.busy || game.noMoves || game.remainingCount === 0) {
      return;
    }
    setAutoOpen(true);
  };

  const runAll = async () => {
    setAutoOpen(false);
    const paid = await wallet.spend(COST_ALL);
    if (!paid) {
      wallet.openShop();
      return;
    }
    void game.autoFillAll();
  };

  const showNextLine = game.noMoves || game.remainingCount === 0;
  const movesLocked = game.noMoves || game.remainingCount === 0;

  useEffect(() => {
    if (!showNextLine) {
      setHighlightNext(false);
    }
  }, [showNextLine]);

  useEffect(() => {
    if (!highlightNext) {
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
  }, [highlightNext, nextPulse]);

  const hasSelection = game.cells.some((cell) => cell.selected && !cell.crossed);

  const onHint = async () => {
    if (game.busy) {
      return;
    }
    if (movesLocked) {
      setNoPartnerHint(false);
      setHighlightNext(true);
      return;
    }
    const paid = freeHintsRef.current <= 0;
    if (paid && !wallet.unlimited && wallet.coins < COST_HINT) {
      wallet.openShop();
      return;
    }
    setHighlightNext(false);
    const outcome = game.hint();
    setNoPartnerHint(outcome === 'no-partner');
    if (outcome === 'no-moves') {
      setHighlightNext(true);
    }
    if (outcome !== 'shown') {
      return;
    }
    if (!paid) {
      setFreeHintsCount(freeHintsRef.current - 1);
      return;
    }
    if (!wallet.unlimited) {
      const spent = await wallet.spend(COST_HINT);
      if (!spent) {
        wallet.openShop();
      }
    }
  };

  useEffect(() => {
    if (!hasSelection) {
      setNoPartnerHint(false);
    }
  }, [hasSelection]);

  const onUndo = () => {
    setNoPartnerHint(false);
    game.undo();
  };

  const onCell = (id: string) => {
    setNoPartnerHint(false);
    game.selectCell(id);
  };

  const onNextLine = () => {
    setHighlightNext(false);
    game.rewriteRemaining();
  };

  const toolbar = (
    <View style={[styles.toolbar, landscape && styles.toolbarLandscape]}>
      <View style={[styles.row, landscape && styles.rowLandscape]}>
        <IconButton
          variant="toolbar"
          accessibilityLabel={hasSelection ? t('game.undoSelection') : t('game.undo')}
          onPress={onUndo}
          disabled={!game.canUndo || game.busy}
        >
          <IconUndo size={22} color={colors.primaryDark} />
        </IconButton>
        <IconButton
          variant="toolbar"
          accessibilityLabel={t('game.redo')}
          onPress={game.redo}
          disabled={!game.canRedo || game.busy}
        >
          <IconForward size={22} color={colors.primaryDark} />
        </IconButton>
        <View style={styles.hintWrap}>
          <IconButton
            variant="toolbar"
            accessibilityLabel={
              freeHints > 0
                ? t('coins.hintFree', { count: freeHints })
                : t('coins.hintCost')
            }
            onPress={() => {
              void onHint();
            }}
            disabled={game.busy}
          >
            <IconHint size={22} color={colors.primaryDark} />
          </IconButton>
          <View
            pointerEvents="none"
            style={[styles.hintBadge, freeHints <= 0 && styles.hintBadgePaid]}
          >
            {freeHints > 0 ? (
              <Text style={styles.hintBadgeText}>{freeHints}</Text>
            ) : (
              <IconCoin size={12} />
            )}
          </View>
        </View>
        <Pressable
          onPress={() => {
            playKeyClick();
            openAuto();
          }}
          disabled={game.busy || movesLocked}
          accessibilityRole="button"
          accessibilityLabel={t('game.autoMenu')}
          style={(state: HoverPress) => [
            styles.autoChip,
            (game.busy || movesLocked) && styles.iconBtnDisabled,
            isHovered(state) && !game.busy && !movesLocked && styles.iconBtnHover,
          ]}
        >
          <Text style={styles.autoChipText}>{t('game.autoMenu')}</Text>
        </Pressable>
        <IconButton
          variant="toolbar"
          accessibilityLabel={t('game.more')}
          onPress={openMore}
          disabled={game.busy}
        >
          <IconMore size={22} color={colors.primaryDark} />
        </IconButton>
      </View>
      {showNextLine ? (
        <Animated.View style={[highlightNext && styles.nextHintWrap, nextPulseStyle]}>
          <Button
            title={t('game.nextLine')}
            onPress={onNextLine}
            disabled={game.busy}
            variant={highlightNext ? 'gold' : 'primary'}
            style={styles.nextBtn}
          />
        </Animated.View>
      ) : null}
    </View>
  );

  if (!valid) {
    return null;
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right', 'bottom']}>
      <View style={[styles.body, landscape && styles.bodyLandscape]}>
        <View style={[styles.main, landscape && styles.mainLandscape]}>
          <View style={[styles.top, landscape && styles.topLandscape]}>
            <View style={styles.metaCloud}>
              <Text style={styles.metaText} numberOfLines={1}>
                {displayName} · {t('game.stage')} {game.stage}
              </Text>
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
            {!landscape && warmLine ? (
              <Text style={styles.warm}>{warmLine}</Text>
            ) : null}
            {game.noMoves ? (
              <Text style={styles.notice}>{t('game.noMoves')}</Text>
            ) : noPartnerHint ? (
              <Text style={styles.notice}>{t('game.hintNoPartner')}</Text>
            ) : (
              <Text style={styles.rules} numberOfLines={landscape ? 1 : 2}>
                {t('game.rulesShort')}
              </Text>
            )}
          </View>

          <View style={styles.boardArea}>
            <DigitBoard
              cells={game.cells}
              columns={game.columns}
              compact={landscape || game.columns > 20}
              interactive={!game.busy && !movesLocked}
              columnLetters={game.columnLetters}
              lettersHidden={privacy.hidePartnerName}
              onToggleLettersHidden={
                game.nameWidth
                  ? () => void privacy.setHidePartnerName(!privacy.hidePartnerName)
                  : undefined
              }
              onPress={onCell}
            />
          </View>
        </View>

        {toolbar}
        <AutoFillOverlay visible={game.busy} progress={game.busyProgress} />
      </View>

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
          setNoPartnerHint(false);
          void enqueueDraft(() => clearGameDraft());
          setFreeHintsCount(FREE_HINTS_PER_READING);
          game.start({ name, age, birthDate: new Date(birthDate) });
        }}
      />
      <AutoFillSheet
        visible={autoOpen}
        coins={wallet.coins}
        unlimited={wallet.unlimited}
        onAll={() => {
          void runAll();
        }}
        onNeedCoins={() => {
          setAutoOpen(false);
          wallet.openShop();
        }}
        onClose={() => setAutoOpen(false)}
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
  mainLandscape: {
    flex: 1,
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
    paddingBottom: 4,
    gap: 4,
  },
  metaCloud: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radii.pill,
    paddingLeft: 14,
    paddingRight: 6,
    paddingVertical: 6,
    gap: 6,
    maxWidth: '100%',
  },
  metaText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primaryDark,
    flexShrink: 1,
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
  warm: {
    fontSize: 15,
    fontWeight: '500',
    fontStyle: 'italic',
    color: colors.primaryDark,
    lineHeight: 21,
    opacity: 0.88,
    paddingHorizontal: 4,
  },
  notice: {
    ...typography.subtitle,
    fontSize: 14,
    fontWeight: '700',
    color: colors.primaryDark,
    paddingHorizontal: 4,
  },
  rules: {
    ...typography.subtitle,
    fontSize: 14,
    paddingHorizontal: 4,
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
    width: 120,
    borderTopWidth: 0,
    borderLeftWidth: 1,
    borderLeftColor: colors.border,
    justifyContent: 'center',
    backgroundColor: colors.bg,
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
    alignItems: 'stretch',
  },
  hintWrap: {
    position: 'relative',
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
    flexGrow: 1,
    minWidth: 72,
    minHeight: 48,
    paddingHorizontal: 12,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  autoChipText: {
    ...typography.button,
    fontSize: 15,
    color: colors.primaryDark,
  },
  nextBtn: {
    minHeight: 48,
  },
  nextHintWrap: {
    borderRadius: radii.lg,
    borderWidth: 2,
    borderColor: colors.gold,
    padding: 2,
    backgroundColor: colors.goldSoft,
  },
});
