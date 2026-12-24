import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const port = process.env.EXPO_PORT ?? '8081';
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
const expoGoUrl = `https://expo.dev/go?url=${encodeURIComponent(expUrl)}`;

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
  'Tunnel (Expo Go):',
  expUrl,
  '',
  'Open via expo.dev (often works when raw exp:// scan fails):',
  expoGoUrl,
];
if (lanUrl) {
  lines.push('', 'LAN (same Wi‑Fi, if tunnel is slow):', lanUrl);
}
writeFileSync(join('.expo', 'expo-go-url.txt'), `${lines.join('\n')}\n`, 'utf8');

const { default: QRCode } = await import('qrcode');
await QRCode.toFile(join('.expo', 'expo-go-qr.png'), expUrl, { margin: 2, width: 480 });
await QRCode.toFile(join('.expo', 'expo-go-qr-expo-dev.png'), expoGoUrl, { margin: 2, width: 480 });
if (lanUrl) {
  await QRCode.toFile(join('.expo', 'expo-go-qr-lan.png'), lanUrl, { margin: 2, width: 480 });
}

console.log(lines.join('\n'));
console.log('\nQR (scan in Expo Go): .expo/expo-go-qr.png → exp:// project URL');
console.log('QR fallback (browser): .expo/expo-go-qr-expo-dev.png');
if (lanUrl) {
  console.log('QR LAN: .expo/expo-go-qr-lan.png');
}