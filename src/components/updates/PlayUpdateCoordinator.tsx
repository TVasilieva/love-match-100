import React, { useEffect, useRef, useState } from 'react';
import { AppState, Linking } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppModal } from '../ui/AppModal';
import { loadPlayInAppUpdates, playInAppUpdatesSupported } from '../../updates/playInAppUpdates';

const PLAY_STORE_APP = 'market://details?id=app.lovematch100';
const PLAY_STORE_WEB = 'https://play.google.com/store/apps/details?id=app.lovematch100';

/**
 * Android Play builds: on open, offer a flexible in-app update (Play sheet).
 * Play's own sheet already has What's new from Console release notes.
 * Expo Go: no native Play module.
 */
export function PlayUpdateCoordinator() {
  const { t } = useTranslation();
  const [installReady, setInstallReady] = useState(false);
  const [updateAvailableVisible, setUpdateAvailableVisible] = useState(false);
  const offeredThisSession = useRef(false);

  useEffect(() => {
    if (!playInAppUpdatesSupported()) {
      return undefined;
    }

    let cancelled = false;
    let updatesMod: Awaited<ReturnType<typeof loadPlayInAppUpdates>> = null;
    let removeDownloaded: (() => void) | undefined;

    const runPlayUpdateCheck = async (offerIfAvailable: boolean) => {
      if (__DEV__ || cancelled) {
        return;
      }
      const mod = updatesMod ?? (await loadPlayInAppUpdates());
      updatesMod = mod;
      if (!mod || cancelled) {
        return;
      }
      try {
        const info = await mod.checkForUpdate();
        if (cancelled) {
          return;
        }
        if (info.readyToInstall) {
          setUpdateAvailableVisible(false);
          setInstallReady(true);
          return;
        }
        if (!offerIfAvailable || offeredThisSession.current || !info.updateAvailable) {
          return;
        }
        offeredThisSession.current = true;
        const started = await mod.startUpdate(false, { autoComplete: false });
        if (!cancelled && !started) {
          setUpdateAvailableVisible(true);
        }
      } catch {
        // Sideload builds and Play propagation gaps: ignore.
      }
    };

    const boot = async () => {
      const mod = await loadPlayInAppUpdates();
      if (cancelled) {
        return;
      }
      updatesMod = mod;
      if (mod && typeof mod.addUpdateListener === 'function') {
        const off = mod.addUpdateListener('updateDownloaded', () => {
          setUpdateAvailableVisible(false);
          setInstallReady(true);
        });
        removeDownloaded = typeof off === 'function' ? off : undefined;
      }
      void runPlayUpdateCheck(true);
    };

    void boot();

    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void runPlayUpdateCheck(false);
      }
    });

    return () => {
      cancelled = true;
      appState.remove();
      removeDownloaded?.();
    };
  }, []);

  const applyDownloadedUpdate = () => {
    setInstallReady(false);
    if (!playInAppUpdatesSupported()) {
      return;
    }
    void loadPlayInAppUpdates().then((mod) => {
      if (mod && typeof mod.completeUpdate === 'function') {
        void mod.completeUpdate().catch(() => undefined);
      }
    });
  };

  const startOfferedUpdate = () => {
    setUpdateAvailableVisible(false);
    if (!playInAppUpdatesSupported()) {
      return;
    }
    void loadPlayInAppUpdates().then(async (mod) => {
      if (!mod) {
        return;
      }
      try {
        const started = await mod.startUpdate(false, { autoComplete: false });
        if (started) {
          return;
        }
      } catch {
        // Fall through to the store listing.
      }
      try {
        await Linking.openURL(PLAY_STORE_APP);
      } catch {
        await Linking.openURL(PLAY_STORE_WEB).catch(() => undefined);
      }
    });
  };

  return (
    <>
      <AppModal
        visible={installReady}
        title={t('updates.installReadyTitle')}
        message={t('updates.installReadyBody')}
        confirmText={t('updates.installNow')}
        cancelText={t('updates.later')}
        onConfirm={applyDownloadedUpdate}
        onCancel={() => setInstallReady(false)}
      />
      <AppModal
        visible={updateAvailableVisible && !installReady}
        title={t('updates.availableTitle')}
        message={t('updates.availableBody')}
        confirmText={t('updates.updateNow')}
        cancelText={t('updates.later')}
        onConfirm={startOfferedUpdate}
        onCancel={() => setUpdateAvailableVisible(false)}
      />
    </>
  );
}
