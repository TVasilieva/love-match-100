import Constants from 'expo-constants';
import { Platform } from 'react-native';

type InAppUpdatesJs = {
  checkForUpdate: () => Promise<{ updateAvailable: boolean; readyToInstall?: boolean }>;
  startUpdate: (immediate: boolean, options?: { autoComplete?: boolean }) => Promise<boolean>;
  completeUpdate: () => Promise<boolean>;
  addUpdateListener: (event: 'updateDownloaded', listener: () => void) => () => void;
};

let cachedModule: InAppUpdatesJs | null | undefined;

function runningInExpoGo(): boolean {
  return Constants.appOwnership === 'expo';
}

/** True only on release Android with Play in-app updates (not Expo Go / not Metro __DEV__). */
export function playInAppUpdatesSupported(): boolean {
  if (Platform.OS !== 'android' || __DEV__ || runningInExpoGo()) {
    return false;
  }
  return true;
}

export async function loadPlayInAppUpdates(): Promise<InAppUpdatesJs | null> {
  if (!playInAppUpdatesSupported()) {
    return null;
  }
  if (cachedModule !== undefined) {
    return cachedModule;
  }
  try {
    const mod = (await import('expo-in-app-updates')) as InAppUpdatesJs;
    cachedModule = mod;
    return mod;
  } catch {
    cachedModule = null;
    return null;
  }
}