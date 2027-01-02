import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { CoinSpendOffer, testerToolsEnabled, unlimitedFromEnv } from '../monetization/coins';
import type { DailyRewardGrant } from '../monetization/dailyRewards';
import { loadWallet, saveWallet, WalletRecord } from '../storage/wallet';

type WalletValue = {
  ready: boolean;
  coins: number;
  bonusHints: number;
  bonusAutos: number;
  unlimited: boolean;
  /** Stored switch. Honored only in tester / __DEV__ builds. */
  devUnlimited: boolean;
  /** Profile switch: Metro, Expo Go, or preview APK with tester tools. */
  devToggleVisible: boolean;
  setDevUnlimited: (value: boolean) => Promise<void>;
  spend: (cost: number) => Promise<boolean>;
  purchaseOffer: (offer: CoinSpendOffer) => Promise<boolean>;
  consumeBonusHint: () => Promise<boolean>;
  consumeBonusAuto: () => Promise<boolean>;
  shopOpen: boolean;
  /** Free hints / auto stages of the open reading, so the shop shows the same totals as the game. */
  readingHints: number;
  readingAutos: number;
  setReadingStock: (hints: number, autos: number) => void;
  openShop: () => void;
  closeShop: () => void;
  grantDailyReward: (grant: Pick<DailyRewardGrant, 'coins' | 'hints' | 'autos'>) => Promise<void>;
};

const WalletContext = createContext<WalletValue | undefined>(undefined);

function freePassActive(devUnlimited: boolean): boolean {
  return unlimitedFromEnv() || (testerToolsEnabled() && devUnlimited);
}

function bonusHintsOf(record: WalletRecord): number {
  return Math.max(0, Math.floor(record.bonusHints ?? 0));
}

function bonusAutosOf(record: WalletRecord): number {
  return Math.max(0, Math.floor(record.bonusAutos ?? 0));
}

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [record, setRecord] = useState<WalletRecord>({ coins: 0, devUnlimited: false });
  const [ready, setReady] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [readingStock, setReadingStockState] = useState({ hints: 0, autos: 0 });
  const setReadingStock = useCallback((hints: number, autos: number) => {
    setReadingStockState((prev) =>
      prev.hints === hints && prev.autos === autos ? prev : { hints, autos },
    );
  }, []);
  const recordRef = useRef(record);
  recordRef.current = record;

  useEffect(() => {
    loadWallet()
      .then(setRecord)
      .finally(() => setReady(true));
  }, []);

  const unlimited = freePassActive(record.devUnlimited);

  const persist = useCallback(async (next: WalletRecord) => {
    recordRef.current = next;
    setRecord(next);
    await saveWallet(next);
  }, []);

  const value = useMemo<WalletValue>(
    () => ({
      ready,
      coins: record.coins,
      bonusHints: bonusHintsOf(record),
      bonusAutos: bonusAutosOf(record),
      unlimited,
      devUnlimited: record.devUnlimited,
      devToggleVisible: testerToolsEnabled(),
      setDevUnlimited: async (enabled) => {
        await persist({ ...recordRef.current, devUnlimited: enabled });
      },
      shopOpen,
      readingHints: readingStock.hints,
      readingAutos: readingStock.autos,
      setReadingStock,
      spend: async (cost) => {
        if (cost <= 0) {
          return true;
        }
        const current = recordRef.current;
        if (freePassActive(current.devUnlimited)) {
          return true;
        }
        if (current.coins < cost) {
          return false;
        }
        await persist({ ...current, coins: current.coins - cost });
        return true;
      },
      purchaseOffer: async (offer) => {
        const current = recordRef.current;
        if (freePassActive(current.devUnlimited)) {
          const hints = offer.hints ?? 0;
          const autos = offer.autos ?? 0;
          if (hints > 0 || autos > 0) {
            await persist({
              ...current,
              bonusHints: bonusHintsOf(current) + hints,
              bonusAutos: bonusAutosOf(current) + autos,
            });
          }
          return true;
        }
        if (current.coins < offer.cost) {
          return false;
        }
        await persist({
          ...current,
          coins: current.coins - offer.cost,
          bonusHints: bonusHintsOf(current) + (offer.hints ?? 0),
          bonusAutos: bonusAutosOf(current) + (offer.autos ?? 0),
        });
        return true;
      },
      consumeBonusHint: async () => {
        const current = recordRef.current;
        const left = bonusHintsOf(current);
        if (left <= 0) {
          return freePassActive(current.devUnlimited);
        }
        await persist({ ...current, bonusHints: left - 1 });
        return true;
      },
      consumeBonusAuto: async () => {
        const current = recordRef.current;
        const left = bonusAutosOf(current);
        if (left <= 0) {
          return freePassActive(current.devUnlimited);
        }
        await persist({ ...current, bonusAutos: left - 1 });
        return true;
      },
      openShop: () => setShopOpen(true),
      closeShop: () => setShopOpen(false),
      grantDailyReward: async (grant) => {
        const current = recordRef.current;
        const coins = Math.max(0, Math.floor(grant.coins));
        const hints = Math.max(0, Math.floor(grant.hints));
        const autos = Math.max(0, Math.floor(grant.autos));
        await persist({
          ...current,
          coins: current.coins + coins,
          bonusHints: bonusHintsOf(current) + hints,
          bonusAutos: bonusAutosOf(current) + autos,
        });
      },
    }),
    [persist, readingStock, ready, record, setReadingStock, shopOpen, unlimited],
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet() {
  const ctx = useContext(WalletContext);
  if (!ctx) {
    throw new Error('useWallet must be used inside WalletProvider');
  }
  return ctx;
}