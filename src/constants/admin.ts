import Constants from 'expo-constants';

function parseEnvAdminRaw(raw: string): string[] {
  const trimmed = raw.trim();
  if (!trimmed) {
    return [];
  }
  try {
    const parsed = JSON.parse(trimmed) as unknown;
    if (Array.isArray(parsed)) {
      return parsed.map((item) => String(item).trim().toLowerCase()).filter(Boolean);
    }
  } catch {
    /* comma-separated fallback */
  }
  return trimmed
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

function loadAdminEmails(): string[] {
  const fromExtra = Constants.expoConfig?.extra?.adminEmails;
  if (Array.isArray(fromExtra) && fromExtra.length > 0) {
    return fromExtra.map((item) => String(item).trim().toLowerCase()).filter(Boolean);
  }
  const fromEnv = process.env.EXPO_PUBLIC_ADMIN_EMAILS;
  if (fromEnv) {
    return parseEnvAdminRaw(fromEnv);
  }
  return [];
}

export const ADMIN_EMAILS: string[] = loadAdminEmails();

export function isAdminEmail(email: string | undefined): boolean {
  if (!email || ADMIN_EMAILS.length === 0) {
    return false;
  }
  const normalized = email.trim().toLowerCase();
  return ADMIN_EMAILS.includes(normalized);
}
