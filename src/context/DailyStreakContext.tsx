import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { DailyRewardGrant } from '../monetization/dailyRewards';
import {
  DailyClaimBlock,
  DailyStreakView,
  applyDailyClaim,
  evaluateDailyStreak,
  loadDailyStreak,
  saveDailyStreak,
  touchDeviceClock,
  type DailyStreakRecord,
} from '../storage/dailyStreak';
import { useWallet } from './WalletContext';

type DailyStreakValue = {
  ready: boolean;
  view: DailyStreakView | null;
  modalOpen: boolean;
  openModal: () => void;
  closeModal: () => void;
  claim: () => Promise<boolean>;
  /** True when today's reward can be collected. */
  canClaim: boolean;
  block: DailyClaimBlock;
  lastClaimed: DailyRewardGrant | null;
};

const DailyStreakContext = createContext<DailyStreakValue | undefined>(undefined);

function nowMs() {
  return Date.now();
}

export function DailyStreakProvider({ children }: { children: React.ReactNode }) {
  const wallet = useWallet();
  const [record, setRecord] = useState<DailyStreakRecord | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [lastClaimed, setLastClaimed] = useState<DailyRewardGrant | null>(null);
  const recordRef = useRef<DailyStreakRecord | null>(null);
  const refresh = useCallback(async () => {
    const base = recordRef.current ?? (await loadDailyStreak());
    const touched = touchDeviceClock(base, nowMs());
    const view = evaluateDailyStreak(touched, nowMs());
    if (view.record !== base) {
      await saveDailyStreak(view.record);
    }
    recordRef.current = view.record;
    setRecord(view.record);
    return view;
  }, []);

  useEffect(() => {
    if (!wallet.ready) {
      return;
    }
    void loadDailyStreak().then((loaded) => {
      recordRef.current = loaded;
      setRecord(loaded);
      void refresh();
    });
  }, [refresh, wallet.ready]);

  useEffect(() => {
    const onState = (state: AppStateStatus) => {
      if (state === 'active') {
        void refresh();
      }
    };
    const sub = AppState.addEventListener('change', onState);
    return () => sub.remove();
  }, [refresh]);

  const view = useMemo(() => {
    if (!record) {
      return null;
    }
    return evaluateDailyStreak(record, nowMs());
  }, [record]);

  const openModal = useCallback(() => {
    void refresh().then(() => setModalOpen(true));
  }, [refresh]);

  const closeModal = useCallback(() => {
    setModalOpen(false);
    setLastClaimed(null);
  }, []);

  const claim = useCallback(async () => {
    const current = recordRef.current;
    if (!current) {
      return false;
    }
    const applied = applyDailyClaim(current, nowMs());
    if (!applied) {
      await refresh();
      return false;
    }
    await saveDailyStreak(applied.record);
    recordRef.current = applied.record;
    setRecord(applied.record);
    await wallet.grantDailyReward(applied.reward);
    setLastClaimed(applied.reward);
    return true;
  }, [refresh, wallet]);

  const value = useMemo<DailyStreakValue>(
    () => ({
      ready: Boolean(record) && wallet.ready,
      view,
      modalOpen,
      openModal,
      closeModal,
      claim,
      canClaim: view?.canClaim ?? false,
      block: view?.block ?? null,
      lastClaimed,
    }),
    [claim, closeModal, lastClaimed, modalOpen, openModal, record, view, wallet.ready],
  );

  return <DailyStreakContext.Provider value={value}>{children}</DailyStreakContext.Provider>;
}

export function useDailyStreak() {
  const ctx = useContext(DailyStreakContext);
  if (!ctx) {
    throw new Error('useDailyStreak must be used inside DailyStreakProvider');
  }
  return ctx;
}

/** Call on Home focus: opens streak modal once per day when a reward is ready. */
export function useDailyStreakHomePrompt(enabled: boolean) {
  const streak = useDailyStreak();
  const prompted = useRef(false);

  useEffect(() => {
    if (!enabled || !streak.ready || prompted.current) {
      return;
    }
    if (!streak.canClaim) {
      return;
    }
    prompted.current = true;
    streak.openModal();
  }, [enabled, streak, streak.canClaim, streak.openModal, streak.ready]);
}