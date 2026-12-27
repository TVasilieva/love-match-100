import Constants from 'expo-constants';
import { supportedLngs } from '../i18n';

/** Directory on GitHub Pages; override base via env / extra (without locale file name). */
const DEFAULT_PRIVACY_BASE_URL = 'https://tvasilieva.github.io/love-match-100/privacy/';

/** One `{lang}.html` per app language in `docs/privacy/` (GitHub Pages). */
const HOSTED_PRIVACY_LOCALES = new Set<string>(supportedLngs);

function readConfiguredPrivacyBase(): string | undefined {
  const fromEnv = process.env.EXPO_PUBLIC_PRIVACY_URL?.trim();
  if (fromEnv) {
    return normalizePrivacyBase(fromEnv);
  }
  const fromExtra = (Constants.expoConfig?.extra?.privacyUrl as string | undefined)?.trim();
  if (fromExtra) {
    return normalizePrivacyBase(fromExtra);
  }
  return undefined;
}

/** Strip trailing index.html or locale file so we can append the right language. */
function normalizePrivacyBase(url: string): string {
  const withoutFile = url.replace(/\/?(?:index|[a-z]{2})\.html$/i, '').replace(/\/$/, '');
  return `${withoutFile}/`;
}

function privacyBaseUrl(): string {
  return readConfiguredPrivacyBase() ?? DEFAULT_PRIVACY_BASE_URL;
}

/** Full URL for the hosted policy in the user’s app language (fallback English). */
export function getPrivacyPolicyUrl(language?: string): string {
  const code = (language ?? 'en').split('-')[0]?.toLowerCase() ?? 'en';
  const page = HOSTED_PRIVACY_LOCALES.has(code) ? code : 'en';
  return `${privacyBaseUrl()}${page}.html`;
}

/** @deprecated Use getPrivacyPolicyUrl(language) */
export const PRIVACY_POLICY_URL = getPrivacyPolicyUrl('en');