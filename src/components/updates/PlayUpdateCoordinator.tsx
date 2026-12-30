import React, { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppModal } from '../ui/AppModal';
import { getLastSeenVersionCode, setLastSeenVersionCode } from '../../storage/whatsNewPrefs';
import { loadPlayInAppUpdates, playInAppUpdatesSupported } from '../../updates/playInAppUpdates';
import { currentAndroidVersionCode } from '../../updates/versionCode';

/**
 * Android Play builds: in-app update check on launch / resume.
 * Whats new: once per versionCode after the user updates the installed build.
 * Expo Go: whats-new only; no native Play module.
 */
export function PlayUpdateCoordinator() {
  const { t } = useTranslation();
  const [installReady, setInstallReady] = useState(false);
  const [whatsNewVisible, setWhatsNewVisible] = useState(false);

  useEffect(() => {
    const versionCode = currentAndroidVersionCode();
    void getLastSeenVersionCode().then((seen) => {
      if (versionCode > 0 && seen > 0 && versionCode > seen) {
        setWhatsNewVisible(true);
      }
      if (seen === 0 && versionCode > 0) {
        void setLastSeenVersionCode(versionCode);
      }
    });

    if (!playInAppUpdatesSupported()) {
      return undefined;
    }

    let updatesMod: Awaited<ReturnType<typeof loadPlayInAppUpdates>> = null;
    let removeDownloaded: (() => void) | undefined;

    const runPlayUpdateCheck = async () => {
      if (__DEV__) {
        return;
      }
      const mod = updatesMod ?? (await loadPlayInAppUpdates());
      updatesMod = mod;
      if (!mod) {
        return;
      }
      try {
        const info = await mod.checkForUpdate();
        if (info.readyToInstall) {
          setInstallReady(true);
          return;
        }
        if (info.updateAvailable) {
          await mod.startUpdate(false, { autoComplete: false });
        }
      } catch {
        // Sideload builds and Play propagation gaps: ignore.
      }
    };

    void loadPlayInAppUpdates().then((mod) => {
      updatesMod = mod;
      if (!mod || typeof mod.addUpdateListener !== 'function') {
        return;
      }
      const off = mod.addUpdateListener('updateDownloaded', () => {
        setInstallReady(true);
      });
      removeDownloaded = typeof off === 'function' ? off : undefined;
      void runPlayUpdateCheck();
    });

    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void runPlayUpdateCheck();
      }
    });

    return () => {
      appState.remove();
      removeDownloaded?.();
    };
  }, []);

  const dismissWhatsNew = () => {
    setWhatsNewVisible(false);
    void setLastSeenVersionCode(currentAndroidVersionCode());
  };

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
        visible={whatsNewVisible}
        title={t('updates.whatsNewTitle')}
        message={t('updates.whatsNewBody')}
        confirmText={t('updates.whatsNewOk')}
        onConfirm={dismissWhatsNew}
      />
    </>
  );
}