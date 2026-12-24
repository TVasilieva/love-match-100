import fs from 'fs';
import path from 'path';

const dir = 'src/i18n/locales';
const en = JSON.parse(fs.readFileSync(path.join(dir, 'en.json'), 'utf8'));

const legacyGalleryKeys = ['primary', 'secondary', 'ghost', 'gold', 'danger', 'disabled'];

function mergeMissing(target, source) {
  for (const [key, value] of Object.entries(source)) {
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      if (typeof target[key] !== 'object' || target[key] === null || Array.isArray(target[key])) {
        target[key] = {};
      }
      mergeMissing(target[key], value);
    } else if (!(key in target)) {
      target[key] = value;
    }
  }
}

for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'en.json')) {
  const filePath = path.join(dir, file);
  const locale = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  mergeMissing(locale, en);
  if (locale.gallery) {
    for (const legacy of legacyGalleryKeys) {
      delete locale.gallery[legacy];
    }
  }
  fs.writeFileSync(filePath, `${JSON.stringify(locale, null, 2)}\n`);
  console.log('synced', file);
}