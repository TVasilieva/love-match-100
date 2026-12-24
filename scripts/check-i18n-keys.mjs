import fs from 'fs';
import path from 'path';

const dir = 'src/i18n/locales';
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json'));

function flatKeys(obj, prefix = '') {
  return Object.entries(obj).flatMap(([k, v]) =>
    typeof v === 'object' && v !== null && !Array.isArray(v)
      ? flatKeys(v, `${prefix}${k}.`)
      : [`${prefix}${k}`],
  );
}

const by = {};
for (const f of files) {
  by[f] = new Set(flatKeys(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))));
}
const base = by['en.json'];
for (const f of files) {
  if (f === 'en.json') continue;
  const missing = [...base].filter((k) => !by[f].has(k)).sort();
  const extra = [...by[f]].filter((k) => !base.has(k)).sort();
  if (missing.length || extra.length) {
    console.log(`\n${f}: missing ${missing.length}, extra ${extra.length}`);
    if (missing.length) console.log('  missing:', missing.join(', '));
    if (extra.length) console.log('  extra:', extra.join(', '));
  }
}