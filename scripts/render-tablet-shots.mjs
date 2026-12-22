/**
 * Google Play tablet screenshots, 1440×2560 (9:16).
 * One set is copied to the 7" and 10" folders.
 * Screen art is composited at its real aspect ratio (contain, no crop, no stretch).
 * Headlines are glyph outlines so librsvg cannot substitute a fallback face.
 */
import { copyFileSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const rawDir = join(root, 'docs/store-assets/tablet/raw');
const outDirs = [
  join(root, 'docs/store-assets/tablet-7'),
  join(root, 'docs/store-assets/tablet-10'),
];

const W = 1440;
const H = 2560;
const S = 4 / 3;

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
  const b = (n) => Math.round(n * S);
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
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
  <circle cx="${b(120)}" cy="${b(1680)}" r="${b(210)}" fill="#F09ABB" fill-opacity="0.45"/>
  <circle cx="${b(980)}" cy="${b(150)}" r="${b(180)}" fill="#C9A6F0" fill-opacity="0.40"/>
  <circle cx="${b(990)}" cy="${b(1760)}" r="${b(160)}" fill="#F3A8C8" fill-opacity="0.38"/>
  <circle cx="${b(90)}" cy="${b(220)}" r="${b(140)}" fill="#D7B6F5" fill-opacity="0.34"/>
  <circle cx="${b(540)}" cy="${b(980)}" r="${b(280)}" fill="#FFFFFF" fill-opacity="0.16"/>
  <rect width="${W}" height="${H}" fill="url(#glow)"/>
</svg>`;
}

function textSvg(shot) {
  const brandSize = 22 * S;
  const hookSize = 78 * S;
  const subSize = 26 * S;
  const payload = {
    width: W,
    height: H,
    lines: [
      {
        text: 'LOVE MATCH 100',
        font: 'body',
        size: brandSize,
        x: W / 2,
        y: 108 * S,
        anchor: 'middle',
        fill: '#C44778',
        tracking: 6.5 * S,
        maxWidth: W - 80,
      },
      {
        text: shot.lines[0],
        font: 'display',
        size: hookSize,
        x: W / 2,
        y: 214 * S,
        anchor: 'middle',
        fill: '#2C1424',
        maxWidth: W - 72,
      },
      {
        text: shot.lines[1],
        font: 'display',
        size: hookSize,
        x: W / 2,
        y: 304 * S,
        anchor: 'middle',
        fill: '#2C1424',
        maxWidth: W - 72,
      },
      {
        text: shot.sub,
        font: 'body',
        size: subSize,
        x: W / 2,
        y: 372 * S,
        anchor: 'middle',
        fill: '#6A4558',
        maxWidth: W - 80,
      },
    ],
  };
  const result = spawnSync('python3', [join(__dirname, 'tablet-glyph-svg.py')], {
    input: JSON.stringify(payload),
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  });
  if (result.status !== 0) {
    throw new Error(result.stderr || result.stdout || 'glyph svg failed');
  }
  return result.stdout;
}

function frameSvg({ x, y, w, h, radius }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <filter id="tabletShadow" x="-30%" y="-20%" width="160%" height="150%">
      <feDropShadow dx="0" dy="22" stdDeviation="26" flood-color="#7A3E62" flood-opacity="0.28"/>
    </filter>
    <linearGradient id="bezel" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#3A2A34"/>
      <stop offset="45%" stop-color="#1A1218"/>
      <stop offset="100%" stop-color="#2A1C24"/>
    </linearGradient>
  </defs>
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" ry="${radius}"
        fill="url(#bezel)" filter="url(#tabletShadow)"/>
  <rect x="${x + 1.2}" y="${y + 1.2}" width="${w - 2.4}" height="${h - 2.4}" rx="${radius - 1}" ry="${radius - 1}"
        fill="none" stroke="#FFFFFF" stroke-opacity="0.18" stroke-width="1.4"/>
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
  const bezel = 14;
  const outerRadius = 48;
  const textBottom = Math.round(400 * S);
  const outerMargin = 40;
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
  const frameW = screenW + bezel * 2;
  const frameH = screenH + bezel * 2;
  const frameX = Math.round((W - frameW) / 2);
  const frameY = textBottom + Math.round((H - outerMargin - textBottom - frameH) / 2);
  const screenX = frameX + bezel;
  const screenY = frameY + bezel;
  const innerRadius = Math.max(18, outerRadius - bezel);

  const bg = await sharp(Buffer.from(backgroundSvg())).png().toBuffer();
  const type = await sharp(Buffer.from(textSvg(shot))).png().toBuffer();
  const frame = await sharp(Buffer.from(frameSvg({
    x: frameX,
    y: frameY,
    w: frameW,
    h: frameH,
    radius: outerRadius,
  }))).png().toBuffer();
  const screen = await roundedScreen(rawPath, screenW, screenH, innerRadius);

  const jpeg = await sharp(bg)
    .composite([
      { input: type, top: 0, left: 0 },
      { input: frame, top: 0, left: 0 },
      { input: screen, top: screenY, left: screenX },
    ])
    .jpeg({ quality: 90, mozjpeg: true })
    .toBuffer();

  if (jpeg.length > 8 * 1024 * 1024) {
    throw new Error(`${shot.id} is ${jpeg.length} bytes, over 8 MB`);
  }

  const primary = join(outDirs[0], `${shot.id}.jpg`);
  await sharp(jpeg).toFile(primary);
  copyFileSync(primary, join(outDirs[1], `${shot.id}.jpg`));

  const out = await sharp(primary).metadata();
  console.log(
    `${shot.id}.jpg ${out.width}x${out.height} frame ${frameW}x${frameH} screen ${screenW}x${screenH} raw ${rawMeta.width}x${rawMeta.height} ${(jpeg.length / 1024).toFixed(0)} KB`,
  );
}

for (const dir of outDirs) {
  mkdirSync(dir, { recursive: true });
}

const keep = new Set(shots.map((shot) => `${shot.id}.jpg`));
for (const dir of outDirs) {
  for (const name of readdirSync(dir)) {
    if (name.endsWith('.jpg') && !keep.has(name)) {
      unlinkSync(join(dir, name));
      console.log('removed stale', dir, name);
    }
  }
}

for (const shot of shots) {
  await renderOne(shot);
}
