/**
 * Google Play feature graphic, 1024×500.
 * Canonical generator: sharp + SVG. Glyphs are outlined with opentype.js
 * because sharp/librsvg ignores CSS @font-face and falls back to fontconfig
 * (DejaVu), which made the previous type look like a system font.
 *
 * Layout, copy, colors, background, and heart match the approved poster.
 * Only the typefaces change. Sizes are refit so each line stays inside the
 * same safe width.
 *
 * Wordmark: Playfair Display Bold (static). Hook: Manrope ExtraBold.
 * Tagline: Manrope Medium, tracked. Chosen over an all-serif headline and
 * over Cormorant: the serif stays on the brand, the Cyrillic question stays
 * a heavy geometric sans so the approved weight and margins hold.
 */
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import sharp from 'sharp';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const outPath = join(root, 'docs/store-assets/play-feature-1024x500.png');
const fontDir = join(root, 'docs/store-assets/fonts');

const W = 1024;
const H = 500;
const SAFE = 72;

const BRAND = 'Love Match 100';
const HOOK = 'Что он к тебе чувствует?';
const TAG = 'загадай · вычеркни · узнай правду';

const HEART_PATH =
  'M50 90C28 72 10 56 10 38C10 22 22 10 34 10C42 10 47.2 15.5 50 23C52.8 15.5 58 10 66 10C78 10 90 22 90 38C90 56 72 72 50 90Z';

const BRAND_FONT = 'PlayfairDisplay-Bold.ttf';
const HOOK_FONT = 'Manrope-ExtraBold-static.ttf';
const TAG_FONT = 'Manrope-Medium-static.ttf';

function ensureOpentype() {
  const depDir = join(__dirname, '.ot-deps');
  const pkg = join(depDir, 'package.json');
  const mod = join(depDir, 'node_modules/opentype.js/package.json');
  if (!existsSync(mod)) {
    mkdirSync(depDir, { recursive: true });
    if (!existsSync(pkg)) writeFileSync(pkg, '{"private":true}\n');
    execSync('npm install --silent opentype.js', { cwd: depDir, stdio: 'inherit' });
  }
  return createRequire(pkg)('opentype.js');
}

const opentype = ensureOpentype();
const fontCache = new Map();

function loadFont(file) {
  if (fontCache.has(file)) return fontCache.get(file);
  const abs = join(fontDir, file);
  if (!existsSync(abs)) throw new Error(`missing font ${abs}`);
  const font = opentype.parse(readFileSync(abs));
  fontCache.set(file, font);
  return font;
}

function measureText(font, text, fontSize, letterSpacingPx) {
  const missing = font.stringToGlyphs(text).filter((g) => !g || g.name === '.notdef' || g.index === 0);
  if (missing.length) {
    throw new Error(`font is missing glyphs for "${text}"`);
  }
  const path = font.getPath(text, 0, 0, fontSize, {
    kerning: true,
    letterSpacing: letterSpacingPx / fontSize,
  });
  const bb = path.getBoundingBox();
  if (!Number.isFinite(bb.x1) || bb.x2 <= bb.x1) throw new Error(`no ink for "${text}"`);
  return {
    d: path.toPathData(2),
    width: bb.x2 - bb.x1,
    height: bb.y2 - bb.y1,
    ascent: -bb.y1,
    descent: bb.y2,
    leftBearing: bb.x1,
  };
}

async function inkBox(svg) {
  const { data, info } = await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let minX = info.width;
  let maxX = 0;
  let minY = info.height;
  let maxY = 0;
  let n = 0;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * info.channels;
      if (data[i + 3] > 40 && data[i] < 90) {
        n++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (!n) throw new Error('no ink in measurement svg');
  return { minX, maxX, minY, maxY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

async function measureHeart(scale) {
  const ox = 30;
  const oy = 30;
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="500" height="500" xmlns="http://www.w3.org/2000/svg">
  <g transform="translate(${ox} ${oy}) scale(${scale})">
    <path fill="#000" d="${HEART_PATH}"/>
  </g>
</svg>`;
  const box = await inkBox(svg);
  return {
    width: box.width,
    height: box.height,
    padX: box.minX - ox,
    padY: box.minY - oy,
    scale,
  };
}

function background() {
  return `
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F489B4"/>
      <stop offset="42%" stop-color="#D9B0F4"/>
      <stop offset="100%" stop-color="#F79EBE"/>
    </linearGradient>
    <radialGradient id="wash" cx="50%" cy="48%" r="58%">
      <stop offset="0%" stop-color="#FFF4F8" stop-opacity="0.28"/>
      <stop offset="70%" stop-color="#FFF4F8" stop-opacity="0"/>
      <stop offset="100%" stop-color="#FFF4F8" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="vignette" cx="50%" cy="50%" r="75%">
      <stop offset="52%" stop-color="#C44778" stop-opacity="0"/>
      <stop offset="100%" stop-color="#B83A72" stop-opacity="0.2"/>
    </radialGradient>
    <filter id="bloom" x="-180" y="-180" width="1384" height="860" filterUnits="userSpaceOnUse">
      <feGaussianBlur stdDeviation="34"/>
    </filter>
    <filter id="orb" x="-120" y="-120" width="1264" height="740" filterUnits="userSpaceOnUse">
      <feGaussianBlur stdDeviation="7"/>
    </filter>
    <filter id="glow" x="-80" y="-80" width="1184" height="660" filterUnits="userSpaceOnUse">
      <feGaussianBlur stdDeviation="16"/>
    </filter>
  </defs>
  <rect width="${W}" height="${H}" fill="#F489B4"/>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <g filter="url(#bloom)">
    <ellipse cx="40" cy="440" rx="280" ry="190" fill="#FF5C93" opacity="0.85"/>
    <ellipse cx="1000" cy="30" rx="260" ry="180" fill="#C48BFF" opacity="0.8"/>
    <ellipse cx="1000" cy="490" rx="220" ry="150" fill="#FF7AAA" opacity="0.7"/>
    <ellipse cx="10" cy="20" rx="200" ry="140" fill="#E2A6FF" opacity="0.65"/>
  </g>
  <g filter="url(#orb)">
    <circle cx="168" cy="108" r="22" fill="#FFFFFF" opacity="0.75"/>
    <circle cx="868" cy="132" r="16" fill="#FFFFFF" opacity="0.7"/>
    <circle cx="132" cy="292" r="11" fill="#FFF7FB" opacity="0.85"/>
    <circle cx="910" cy="308" r="18" fill="#FFFFFF" opacity="0.6"/>
    <circle cx="512" cy="46" r="13" fill="#FFFFFF" opacity="0.55"/>
    <circle cx="286" cy="448" r="24" fill="#FFE6F3" opacity="0.7"/>
    <circle cx="748" cy="442" r="20" fill="#FFE6F3" opacity="0.65"/>
    <circle cx="430" cy="92" r="8" fill="#FFFFFF" opacity="0.8"/>
    <circle cx="620" cy="400" r="9" fill="#FFFFFF" opacity="0.75"/>
  </g>
  <rect width="${W}" height="${H}" fill="url(#wash)"/>
  <rect width="${W}" height="${H}" fill="url(#vignette)"/>
  `;
}

function heartMarkup(inkX, inkY, heart) {
  const tx = inkX - heart.padX;
  const ty = inkY - heart.padY;
  return `
  <g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${heart.scale})">
    <g filter="url(#glow)" opacity="0.45">
      <path fill="#E56B9A" d="${HEART_PATH}"/>
    </g>
    <path fill="#E56B9A" d="${HEART_PATH}"/>
  </g>`;
}

async function heartForInk(inkH) {
  const probe = await measureHeart(1);
  const scale = inkH / probe.height;
  return measureHeart(Number(scale.toFixed(4)));
}

function fitHook(font, maxWidth, tracking) {
  let chosen = null;
  for (let size = 84; size >= 34; size -= 1) {
    const m = measureText(font, HOOK, size, tracking);
    if (m.width <= maxWidth) {
      chosen = { size, tracking, ...m };
      break;
    }
  }
  if (!chosen) throw new Error('hook does not fit');
  return chosen;
}

function fitTag(font, maxWidth, size) {
  if (size < 13) throw new Error('tagline does not fit');
  let best = null;
  for (let tracking = 1.15; tracking <= 2.7; tracking = Math.round((tracking + 0.15) * 100) / 100) {
    const m = measureText(font, TAG, size, tracking);
    if (m.width <= maxWidth) best = { size, tracking, ...m };
    else break;
  }
  if (!best) return fitTag(font, maxWidth, size - 1);
  return best;
}

function textRun(measured, x, baseline, color) {
  return `<g fill="${color}" transform="translate(${x.toFixed(2)} ${baseline.toFixed(2)})"><path d="${measured.d}"/></g>`;
}

async function renderPoster(dest) {
  const hookColor = '#1C0C14';
  const brandColor = '#4A1E36';
  const tagColor = '#5C4152';
  const hookTracking = 0;
  const brandTracking = 0.6;

  const brandFont = loadFont(BRAND_FONT);
  const hookFont = loadFont(HOOK_FONT);
  const tagFont = loadFont(TAG_FONT);

  const hook = fitHook(hookFont, W - SAFE * 2, hookTracking);
  const brandSize = Math.round(hook.size * 0.7);
  const brand = measureText(brandFont, BRAND, brandSize, brandTracking);
  const tag = fitTag(tagFont, Math.round(hook.width * 0.9), 18);
  const heart = await heartForInk(Math.round(brandSize * 1.12));
  const logoGap = 14;
  const logoW = heart.width + logoGap + brand.width;
  const logoX = Math.round((W - logoW) / 2);

  const rowH = Math.max(heart.height, brand.height);
  const gapBrand = 22;
  const gapHook = 16;
  const total = rowH + gapBrand + hook.height + gapHook + tag.height;
  const top = Math.round((H - total) / 2);
  const brandTop = top + Math.round((rowH - brand.height) / 2);
  // Lobes carry the heart's weight, so drop the bbox a couple of pixels.
  const heartTop = top + Math.round((rowH - heart.height) / 2) + 2;
  const hookTop = top + rowH + gapBrand;
  const tagTop = hookTop + hook.height + gapHook;

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
  ${background()}
  ${heartMarkup(logoX, heartTop, heart)}
  ${textRun(brand, logoX + heart.width + logoGap - brand.leftBearing, brandTop + brand.ascent, brandColor)}
  ${textRun(hook, Math.round((W - hook.width) / 2) - hook.leftBearing, hookTop + hook.ascent, hookColor)}
  ${textRun(tag, Math.round((W - tag.width) / 2) - tag.leftBearing, tagTop + tag.ascent, tagColor)}
</svg>`;

  mkdirSync(dirname(dest), { recursive: true });
  await sharp(Buffer.from(svg), { density: 144 })
    .resize(W, H, { kernel: 'lanczos3' })
    .png({ compressionLevel: 9 })
    .toFile(dest);

  const meta = await sharp(dest).metadata();
  if (meta.width !== W || meta.height !== H) {
    throw new Error(`${dest} is ${meta.width}x${meta.height}`);
  }
  const bounds = await contentBounds(dest);
  const side = Math.min(bounds.left, bounds.right);
  const centerDelta = Math.abs(bounds.cx - W / 2);
  console.log(
    `wrote ${dest} ${meta.width}x${meta.height}`,
    `hook ${hook.size}px ${hook.width.toFixed(0)}x${hook.height.toFixed(0)}`,
    `brand ${brandSize}px ${brand.width.toFixed(0)}x${brand.height.toFixed(0)}`,
    `heart ${heart.width}x${heart.height}`,
    `tag ${tag.size}px track ${tag.tracking} ${tag.width.toFixed(0)}x${tag.height.toFixed(0)}`,
    `margins L${bounds.left} R${bounds.right} T${bounds.top} B${bounds.bottom}`,
    `centerΔ ${centerDelta.toFixed(1)}`,
  );
  if (bounds.dark < 800) throw new Error('hook text did not render');
  if (side < SAFE - 4) throw new Error(`side margin ${side}px is inside the safe area`);
  if (centerDelta > 8) throw new Error(`content is off-center by ${centerDelta.toFixed(1)}px`);
}

async function contentBounds(pngPath) {
  const { data, info } = await sharp(pngPath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let minX = info.width;
  let maxX = 0;
  let minY = info.height;
  let maxY = 0;
  let dark = 0;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * info.channels;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];
      const isDark = a > 180 && r < 90 && g < 70 && b < 80;
      if (!isDark) continue;
      dark++;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  return {
    dark,
    left: minX,
    right: info.width - 1 - maxX,
    top: minY,
    bottom: info.height - 1 - maxY,
    cx: (minX + maxX) / 2,
  };
}

await renderPoster(outPath);
