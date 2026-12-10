import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { testerToolsEnabled, unlimitedFromEnv } from '../monetization/coins';
import { loadWallet, saveWallet, WalletRecord } from '../storage/wallet';

type WalletValue = {
  ready: boolean;
  coins: number;
  unlimited: boolean;
  /** Stored switch. Honored only in tester / __DEV__ builds. */
  devUnlimited: boolean;
  /** Profile switch: Metro, Expo Go, or preview APK with tester tools. */
  devToggleVisible: boolean;
  setDevUnlimited: (value: boolean) => Promise<void>;
  spend: (cost: number) => Promise<boolean>;
  shopOpen: boolean;
  openShop: () => void;
  closeShop: () => void;
};

const WalletContext = createContext<WalletValue | undefined>(undefined);

function freePassActive(devUnlimited: boolean): boolean {
  return unlimitedFromEnv() || (testerToolsEnabled() && devUnlimited);
}

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [record, setRecord] = useState<WalletRecord>({ coins: 0, devUnlimited: false });
  const [ready, setReady] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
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
      unlimited,
      devUnlimited: record.devUnlimited,
      devToggleVisible: testerToolsEnabled(),
      setDevUnlimited: async (enabled) => {
        await persist({ ...recordRef.current, devUnlimited: enabled });
      },
      shopOpen,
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
      openShop: () => setShopOpen(true),
      closeShop: () => setShopOpen(false),
    }),
    [persist, ready, record.coins, record.devUnlimited, shopOpen, unlimited],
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
