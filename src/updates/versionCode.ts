import Constants from 'expo-constants';

export function currentAndroidVersionCode(): number {
  const fromConfig = Constants.expoConfig?.android?.versionCode;
  if (typeof fromConfig === 'number' && fromConfig > 0) {
    return fromConfig;
  }
  return 0;
}