import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const port = process.env.EXPO_PORT ?? '8081';
const includeExpoDevPage = process.env.EXPO_QR_INCLUDE_EXPO_DEV_PAGE === '1';

const res = await fetch(`http://127.0.0.1:${port}/`, {
  headers: { 'expo-platform': 'android' },
});
if (!res.ok) {
  console.error(`Metro not ready on :${port} (${res.status})`);
  process.exit(1);
}
const manifest = (await res.json()) as {
  extra?: {
    expoClient?: {
      hostUri?: string;
      slug?: string;
    };
  };
};
const hostUri = manifest.extra?.expoClient?.hostUri;
const slug = manifest.extra?.expoClient?.slug ?? 'love-match-100';
if (!hostUri) {
  console.error('No hostUri in manifest — is `expo start --tunnel` running?');
  process.exit(1);
}
const expUrl = hostUri.includes('://') ? hostUri : `exp://${hostUri}`;

let lanUrl: string | null = null;
try {
  const lanIp = execSync("ip route get 1.1.1.1 2>/dev/null | awk '{for(i=1;i<=NF;i++) if ($i==\"src\") {print $(i+1); exit}}'", {
    encoding: 'utf8',
  }).trim();
  if (lanIp && /^\d+\.\d+\.\d+\.\d+$/.test(lanIp)) {
    lanUrl = `exp://${lanIp}:${port}`;
  }
} catch {
  lanUrl = null;
}

mkdirSync('.expo', { recursive: true });

const lines = [
  `# ${slug} — ${new Date().toISOString()}`,
  '',
  'SCAN THIS (Expo Go app already installed):',
  expUrl,
  '',
  'QR image: .expo/expo-go-qr.png',
];
if (lanUrl) {
  lines.push('', 'LAN (same Wi‑Fi):', lanUrl, 'QR LAN: .expo/expo-go-qr-lan.png');
}
if (includeExpoDevPage) {
  const expoGoInstallUrl = `https://expo.dev/go?url=${encodeURIComponent(expUrl)}`;
  lines.push('', 'Optional browser helper (NOT for QR — may open Expo install):', expoGoInstallUrl);
}

writeFileSync(join('.expo', 'expo-go-url.txt'), `${lines.join('\n')}\n`, 'utf8');

const { default: QRCode } = await import('qrcode');
const qrOpts = { margin: 2, width: 480 };
await QRCode.toFile(join('.expo', 'expo-go-qr.png'), expUrl, qrOpts);

if (lanUrl) {
  await QRCode.toFile(join('.expo', 'expo-go-qr-lan.png'), lanUrl, qrOpts);
}

if (includeExpoDevPage) {
  const expoGoInstallUrl = `https://expo.dev/go?url=${encodeURIComponent(expUrl)}`;
  await QRCode.toFile(join('.expo', 'expo-go-qr-expo-dev.png'), expoGoInstallUrl, qrOpts);
}

console.log(lines.join('\n'));
console.log('\n✓ App QR: .expo/expo-go-qr.png  (encodes exp:// — open in Expo Go scanner)');