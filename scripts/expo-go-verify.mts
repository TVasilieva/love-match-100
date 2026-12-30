/**
 * Pre-flight before sharing Expo Go QR: Metro up, manifest has tunnel hostUri, bundle entry resolves.
 */
import { execSync } from 'node:child_process';

const port = process.env.EXPO_PORT ?? '8081';
const base = `http://127.0.0.1:${port}`;

async function main() {
  const res = await fetch(`${base}/`, {
    headers: { 'expo-platform': 'android' },
  });
  if (!res.ok) {
    console.error(`Metro not ready on :${port} (HTTP ${res.status}).`);
    console.error('Start: npx expo start --tunnel --port 8081 -c');
    process.exit(1);
  }

  const manifest = (await res.json()) as {
    extra?: { expoClient?: { hostUri?: string; slug?: string } };
  };
  const hostUri = manifest.extra?.expoClient?.hostUri;
  if (!hostUri) {
    console.error('Manifest has no extra.expoClient.hostUri. Is tunnel running?');
    process.exit(1);
  }

  if (!hostUri.includes('exp.') && !hostUri.includes('expo.app') && !hostUri.includes(':')) {
    console.error(`Unexpected hostUri: ${hostUri}`);
    process.exit(1);
  }

  const bundleProbe = await fetch(
    `${base}/node_modules/expo/AppEntry.bundle?platform=android&dev=true&minify=false`,
  );
  if (!bundleProbe.ok) {
    console.error(`Bundle probe failed (HTTP ${bundleProbe.status}). Check Metro logs for red errors.`);
    process.exit(1);
  }

  const bundleBody = await bundleProbe.text();
  const head = bundleBody.slice(0, 4000);
  if (head.includes('Unable to resolve module') || head.includes('Metro has encountered an error')) {
    console.error('Bundle contains Metro resolution errors. Fix before scanning QR.');
    console.error(head.slice(0, 1200));
    process.exit(1);
  }

  if (process.env.EXPO_UPDATES_NATIVE !== '1' && bundleBody.includes('ExpoInAppUpdates')) {
    console.error(
      'Bundle still loads Play in-app updates native code (Expo Go will crash).',
    );
    console.error('Fix: metro.config.js stub + restart: npx expo start --tunnel --port 8081 -c');
    process.exit(1);
  }

  console.log('✓ Metro manifest OK');
  console.log(`✓ hostUri: ${hostUri}`);
  console.log('✓ Android bundle entry resolves');

  execSync('npm run expo:qr', { stdio: 'inherit', cwd: process.cwd() });
}

await main();