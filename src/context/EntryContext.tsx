import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import i18n from '../i18n';
import {
  applyHomePreviewSeed,
  clearHomePreviewSeed,
  homePreviewSeedEnabled,
} from '../storage/devHomePreviewSeed';
import { hasEntered, markEntered } from '../storage/store';

type EntryValue = {
  ready: boolean;
  entered: boolean;
  enter: () => Promise<void>;
};

const EntryContext = createContext<EntryValue | undefined>(undefined);

export function EntryProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (homePreviewSeedEnabled()) {
        await applyHomePreviewSeed(i18n.language);
      } else if (__DEV__) {
        // One-shot preview seed must not stick around after the flag is turned off.
        await clearHomePreviewSeed();
      }
      const enteredFlag = await hasEntered();
      if (!cancelled) {
        setEntered(enteredFlag);
        setReady(true);
      }
    })().catch(() => {
      if (!cancelled) {
        setReady(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo<EntryValue>(
    () => ({
      ready,
      entered,
      enter: async () => {
        await markEntered();
        setEntered(true);
      },
    }),
    [entered, ready],
  );

  return <EntryContext.Provider value={value}>{children}</EntryContext.Provider>;
}

export function useEntry() {
  const ctx = useContext(EntryContext);
  if (!ctx) {
    throw new Error('useEntry must be used inside EntryProvider');
  }
  return ctx;
}
