import Constants from 'expo-constants';

/**
 * Play versionName from app.json `expo.version` (e.g. `1.0.0 (10)`).
 * Keep in sync with `android.versionCode` = N.
 */
export function appVersionLabel(): string {
  return (
    Constants.nativeApplicationVersion ??
    Constants.expoConfig?.version ??
    '1.0.0'
  );
}

/**
 * Small site-style footer: `v1.0.0 (build 10)`.
 */
export function appVersionFooter(): string {
  const raw = appVersionLabel().trim();
  const fromName = raw.match(/^v?\s*(\d+\.\d+\.\d+)\s*(?:\((\d+)\))?\s*$/i);
  const stripped = raw.replace(/^v/i, '').replace(/\s*\(\d+\)\s*$/, '').trim();
  const base = fromName?.[1] || stripped || '1.0.0';
  const fromParen = fromName?.[2];
  const build =
    fromParen ??
    Constants.nativeBuildVersion ??
    (Constants.expoConfig?.android as { versionCode?: number } | undefined)?.versionCode ??
    null;
  if (build != null && String(build).length > 0) {
    return `v${base} (build ${build})`;
  }
  return `v${base}`;
}
