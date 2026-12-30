import Constants from 'expo-constants';

function asPositiveInt(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return Math.trunc(value);
  }
  if (typeof value === 'string' && value.trim()) {
    const parsed = Number.parseInt(value, 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return 0;
}

function versionCodeFromLabel(label: string | null | undefined): number {
  if (!label) {
    return 0;
  }
  const match = label.match(/\((\d+)\)/);
  return match ? asPositiveInt(match[1]) : 0;
}

export function currentAndroidVersionCode(): number {
  const fromConfig = asPositiveInt(Constants.expoConfig?.android?.versionCode);
  if (fromConfig > 0) {
    return fromConfig;
  }
  const fromNative = asPositiveInt(Constants.nativeBuildVersion);
  if (fromNative > 0) {
    return fromNative;
  }
  return versionCodeFromLabel(Constants.expoConfig?.version ?? Constants.nativeApplicationVersion);
}
