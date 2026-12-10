import Constants from 'expo-constants';

/** Hosted privacy page for App Store / Play. Override in `.env`. */
export const PRIVACY_POLICY_URL =
  process.env.EXPO_PUBLIC_PRIVACY_URL?.trim() ||
  (Constants.expoConfig?.extra?.privacyUrl as string | undefined)?.trim() ||
  'https://lovematch100.app/privacy';
