import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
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
    hasEntered()
      .then(setEntered)
      .finally(() => setReady(true));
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
