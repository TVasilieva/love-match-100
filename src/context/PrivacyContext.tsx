import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getHidePartnerName, setHidePartnerName as persistHidePartnerName } from '../storage/privacyPrefs';

type PrivacyContextValue = {
  ready: boolean;
  hidePartnerName: boolean;
  setHidePartnerName: (value: boolean) => Promise<void>;
};

const PrivacyContext = createContext<PrivacyContextValue | undefined>(undefined);

export function PrivacyProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [hidePartnerName, setHideState] = useState(false);

  useEffect(() => {
    getHidePartnerName()
      .then(setHideState)
      .finally(() => setReady(true));
  }, []);

  const setHidePartnerName = useCallback(async (value: boolean) => {
    setHideState(value);
    await persistHidePartnerName(value);
  }, []);

  const value = useMemo(
    () => ({ ready, hidePartnerName, setHidePartnerName }),
    [ready, hidePartnerName, setHidePartnerName],
  );

  return <PrivacyContext.Provider value={value}>{children}</PrivacyContext.Provider>;
}

export function usePrivacy() {
  const ctx = useContext(PrivacyContext);
  if (!ctx) {
    throw new Error('usePrivacy must be used inside PrivacyProvider');
  }
  return ctx;
}
