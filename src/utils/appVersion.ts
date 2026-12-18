import Constants from 'expo-constants';

/** Same string as Android versionName / Play testing label (from app.json `version`). */
export function appVersionLabel(): string {
  return (
    Constants.nativeApplicationVersion ??
    Constants.expoConfig?.version ??
    '—'
  );
}