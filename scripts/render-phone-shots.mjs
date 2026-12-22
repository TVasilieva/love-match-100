/**
 * Google Play phone screenshots, 1080×1920.
 * Screen art is composited at its real aspect ratio (contain, no crop, no stretch).
 */
import { mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const phoneDir = join(root, 'docs/store-assets/phone');
const rawDir = join(phoneDir, 'raw');
const fontDir = join(root, 'docs/store-assets/fonts');

const displayUrl = pathToFileURL(join(fontDir, 'CormorantGaramond-Bold.ttf')).href;
const bodyUrl = pathToFileURL(join(fontDir, 'Manrope-SemiBold.ttf')).href;

const W = 1080;
const H = 1920;

const shots = [
  {
    id: '01-home',
    lines: ['Узнай, что', 'между вами'],
    sub: 'мягкое гадание «Сотня»',
  },
  {
    id: '02-fortune',
    lines: ['Загадай человека', 'и дату'],
    sub: 'ответ придётся именно на неё',
  },
  {
    id: '03-game',
    lines: ['Вычеркни пары —', 'получи число'],
    sub: 'одинаковые или в сумме 10',
  },
  {
    id: '04-result',
    lines: ['Цифры сложились', 'в ответ'],
    sub: '13 · симпатия · к свадьбе',
  },
  {
    id: '05-shop',
    lines: ['Подсказка,', 'когда застряла'],
    sub: '3 бесплатно · дальше за монеты',
  },
];

function backgroundSvg() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <style type="text/css"><![CDATA[
      @font-face { font-family: 'DisplayLM'; src: url('${displayUrl}'); font-weight: 700; }
      @font-face { font-family: 'BodyLM'; src: url('${bodyUrl}'); font-weight: 600; }
    ]]></style>
    <linearGradient id="bg" x1="8%" y1="0%" x2="92%" y2="100%">
      <stop offset="0%" stop-color="#F8D5E6"/>
      <stop offset="38%" stop-color="#F3D4F0"/>
      <stop offset="70%" stop-color="#E7D0F6"/>
      <stop offset="100%" stop-color="#F6C3D8"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="42%" r="62%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.42"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <circle cx="120" cy="1680" r="210" fill="#F09ABB" fill-opacity="0.45"/>
  <circle cx="980" cy="150" r="180" fill="#C9A6F0" fill-opacity="0.40"/>
  <circle cx="990" cy="1760" r="160" fill="#F3A8C8" fill-opacity="0.38"/>
  <circle cx="90" cy="220" r="140" fill="#D7B6F5" fill-opacity="0.34"/>
  <circle cx="540" cy="980" r="280" fill="#FFFFFF" fill-opacity="0.16"/>
  <rect width="${W}" height="${H}" fill="url(#glow)"/>
</svg>`;
}

function textSvg({ lines, sub }) {
  const [a, b] = lines;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <style type="text/css"><![CDATA[
      @font-face { font-family: 'DisplayLM'; src: url('${displayUrl}'); font-weight: 700; }
      @font-face { font-family: 'BodyLM'; src: url('${bodyUrl}'); font-weight: 600; }
    ]]></style>
  </defs>
  <text x="540" y="108" text-anchor="middle"
        font-family="BodyLM, sans-serif" font-size="22" font-weight="600"
        fill="#C44778" letter-spacing="6.5">LOVE MATCH 100</text>
  <text x="540" y="214" text-anchor="middle"
        font-family="DisplayLM, serif" font-size="78" font-weight="700"
        fill="#2C1424">${escapeXml(a)}</text>
  <text x="540" y="304" text-anchor="middle"
        font-family="DisplayLM, serif" font-size="78" font-weight="700"
        fill="#2C1424">${escapeXml(b)}</text>
  <text x="540" y="372" text-anchor="middle"
        font-family="BodyLM, sans-serif" font-size="26" font-weight="600"
        fill="#6A4558">${escapeXml(sub)}</text>
</svg>`;
}

function escapeXml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function frameSvg({ x, y, w, h, radius }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <filter id="phoneShadow" x="-30%" y="-20%" width="160%" height="150%">
      <feDropShadow dx="0" dy="18" stdDeviation="22" flood-color="#7A3E62" flood-opacity="0.28"/>
    </filter>
    <linearGradient id="bezel" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#3A2A34"/>
      <stop offset="45%" stop-color="#1A1218"/>
      <stop offset="100%" stop-color="#2A1C24"/>
    </linearGradient>
  </defs>
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" ry="${radius}"
        fill="url(#bezel)" filter="url(#phoneShadow)"/>
  <rect x="${x + 1.5}" y="${y + 1.5}" width="${w - 3}" height="${h - 3}" rx="${radius - 1}" ry="${radius - 1}"
        fill="none" stroke="#FFFFFF" stroke-opacity="0.18" stroke-width="1.5"/>
</svg>`;
}

async function roundedScreen(rawPath, width, height, radius) {
  const screen = await sharp(rawPath)
    .resize(width, height, { fit: 'fill' })
    .png()
    .toBuffer();

  const placed = await sharp(screen).metadata();
  if (placed.width !== width || placed.height !== height) {
    throw new Error(
      `Screen ${rawPath} resized to ${placed.width}x${placed.height}, expected ${width}x${height}`,
    );
  }

  const mask = Buffer.from(
    `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${width}" height="${height}" rx="${radius}" ry="${radius}" fill="#fff"/>
    </svg>`,
  );

  return sharp(screen)
    .composite([{ input: mask, blend: 'dest-in' }])
    .png()
    .toBuffer();
}

function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

async function renderOne(shot) {
  const rawPath = join(rawDir, `${shot.id}.png`);
  const rawMeta = await sharp(rawPath).metadata();
  const bezel = 16;
  const outerRadius = 46;
  const textBottom = 400;
  const outerMargin = 48;
  const maxScreenW = W - outerMargin * 2 - bezel * 2;
  const maxScreenH = H - textBottom - outerMargin - bezel * 2;
  const unit = gcd(rawMeta.width, rawMeta.height);
  const unitW = rawMeta.width / unit;
  const unitH = rawMeta.height / unit;
  const scale = Math.floor(Math.min(maxScreenW / unitW, maxScreenH / unitH));
  if (scale < 1) {
    throw new Error(`No integer scale fits ${rawMeta.width}x${rawMeta.height}`);
  }
  const screenW = unitW * scale;
  const screenH = unitH * scale;
  if (screenW * rawMeta.height !== screenH * rawMeta.width) {
    throw new Error(`Aspect drift for ${shot.id}`);
  }
  const phoneW = screenW + bezel * 2;
  const phoneH = screenH + bezel * 2;
  const phoneX = Math.round((W - phoneW) / 2);
  const phoneY = textBottom + Math.round((H - outerMargin - textBottom - phoneH) / 2);
  const screenX = phoneX + bezel;
  const screenY = phoneY + bezel;
  const innerRadius = Math.max(18, outerRadius - bezel);

  const bg = await sharp(Buffer.from(backgroundSvg())).png().toBuffer();
  const type = await sharp(Buffer.from(textSvg(shot))).png().toBuffer();
  const frame = await sharp(Buffer.from(frameSvg({
    x: phoneX,
    y: phoneY,
    w: phoneW,
    h: phoneH,
    radius: outerRadius,
  }))).png().toBuffer();
  const screen = await roundedScreen(rawPath, screenW, screenH, innerRadius);

  const outPath = join(phoneDir, `${shot.id}.jpg`);
  await sharp(bg)
    .composite([
      { input: type, top: 0, left: 0 },
      { input: frame, top: 0, left: 0 },
      { input: screen, top: screenY, left: screenX },
    ])
    .jpeg({ quality: 92, mozjpeg: true })
    .toFile(outPath);

  const out = await sharp(outPath).metadata();
  console.log(
    `${shot.id}.jpg ${out.width}x${out.height} phone ${phoneW}x${phoneH} screen ${screenW}x${screenH} raw ${rawMeta.width}x${rawMeta.height}`,
  );
}

mkdirSync(phoneDir, { recursive: true });

const keep = new Set(shots.map((shot) => `${shot.id}.jpg`));
for (const name of readdirSync(phoneDir)) {
  if (name.endsWith('.jpg') && !keep.has(name)) {
    unlinkSync(join(phoneDir, name));
    console.log('removed stale', name);
  }
}

for (const shot of shots) {
  await renderOne(shot);
}
