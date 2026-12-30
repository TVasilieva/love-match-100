/** Metro resolves `expo-in-app-updates` here for Expo Go / local dev (no native module). */
export const AppUpdateType = { FLEXIBLE: 0, IMMEDIATE: 1 };

export async function checkForUpdate() {
  return { updateAvailable: false, readyToInstall: false };
}

export async function startUpdate() {
  return false;
}

export async function completeUpdate() {
  return false;
}

export function addUpdateListener() {
  return () => undefined;
}