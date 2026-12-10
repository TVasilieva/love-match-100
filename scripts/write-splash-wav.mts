import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getSplashPcm, SAMPLE_RATE } from '../src/audio/renderSplashAnthem.ts';

const pcm = getSplashPcm();
const bytes = Buffer.alloc(44 + pcm.length * 2);
bytes.write('RIFF', 0);
bytes.writeUInt32LE(36 + pcm.length * 2, 4);
bytes.write('WAVE', 8);
bytes.write('fmt ', 12);
bytes.writeUInt32LE(16, 16);
bytes.writeUInt16LE(1, 20);
bytes.writeUInt16LE(1, 22);
bytes.writeUInt32LE(SAMPLE_RATE, 24);
bytes.writeUInt32LE(SAMPLE_RATE * 2, 28);
bytes.writeUInt16LE(2, 32);
bytes.writeUInt16LE(16, 34);
bytes.write('data', 36);
bytes.writeUInt32LE(pcm.length * 2, 40);

let sum = 0;
for (let i = 0; i < pcm.length; i += 1) {
  const sample = Math.max(-1, Math.min(1, pcm[i]));
  sum += sample * sample;
  bytes.writeInt16LE(Math.round(sample * 32767), 44 + i * 2);
}

const dir = dirname(fileURLToPath(import.meta.url));
const out = join(dir, '../assets/audio/splash-anthem.wav');
writeFileSync(out, bytes);
const rms = Math.sqrt(sum / pcm.length);
console.log(
  `wrote ${out} ${(bytes.length / 1024).toFixed(0)}KB ${(pcm.length / SAMPLE_RATE).toFixed(2)}s rms ${rms.toFixed(3)}`,
);
