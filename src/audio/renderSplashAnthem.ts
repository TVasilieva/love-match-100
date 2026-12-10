/** Original splash sting. Short, whistleable, meant to loop. */

export const SAMPLE_RATE = 44100;
export const SPLASH_BPM = 150;

const BEAT = 60 / SPLASH_BPM;
const LOOP_BEATS = 8;

type Kind = 'pluck' | 'bass' | 'hat' | 'kick';

type Event = {
  at: number;
  dur: number;
  freq: number;
  gain: number;
  kind: Kind;
};

function midi(note: number) {
  return 440 * 2 ** ((note - 69) / 12);
}

function ev(at: number, dur: number, note: number, gain: number, kind: Kind): Event {
  return { at, dur, freq: midi(note), gain, kind };
}

const MELODY: Array<[number, number]> = [
  [0, 76],
  [0.5, 79],
  [1, 84],
  [1.5, 79],
  [2, 81],
  [2.5, 84],
  [3, 83],
  [3.5, 79],
  [4, 81],
  [4.5, 84],
  [5, 86],
  [5.5, 84],
  [6, 83],
  [6.5, 81],
  [7, 79],
  [7.5, 76],
];

const BASS: Array<[number, number]> = [
  [0, 48],
  [0.5, 48],
  [1, 43],
  [1.5, 43],
  [2, 45],
  [2.5, 45],
  [3, 40],
  [3.5, 40],
  [4, 41],
  [4.5, 41],
  [5, 45],
  [5.5, 45],
  [6, 43],
  [6.5, 43],
  [7, 48],
  [7.5, 43],
];

function buildScore(): Event[] {
  const events: Event[] = [];
  MELODY.forEach(([at, note]) => {
    events.push(ev(at, 0.42, note, 0.34, 'pluck'));
  });
  [0, 2, 4, 6].forEach((at) => {
    const note = MELODY.find(([start]) => start === at)?.[1];
    if (note) {
      events.push(ev(at, 0.55, note - 12, 0.16, 'pluck'));
    }
  });
  BASS.forEach(([at, note]) => {
    events.push(ev(at, 0.34, note, 0.42, 'bass'));
  });
  for (let at = 0; at < LOOP_BEATS; at += 0.5) {
    const downbeat = at % 2 === 0;
    if (downbeat) {
      events.push({ at, dur: 0.18, freq: 90, gain: 0.55, kind: 'kick' });
    } else {
      events.push({ at, dur: 0.08, freq: 1800, gain: 0.16, kind: 'hat' });
    }
    events.push({ at: at + 0.25, dur: 0.04, freq: 2400, gain: 0.07, kind: 'hat' });
  }
  return events;
}

const SCORE = buildScore();

function hash(n: number) {
  const x = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  const y = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  return ((y ^ (y >>> 16)) >>> 0) / 4294967296;
}

function sampleAt(event: Event, time: number, index: number) {
  if (time < 0) {
    return 0;
  }
  if (event.kind === 'kick') {
    const freq = 160 * Math.exp(-time * 22) + 52;
    return Math.sin(2 * Math.PI * freq * time) * Math.exp(-time * 16);
  }
  if (event.kind === 'hat') {
    const noise = hash(index + Math.floor(event.at * 1000)) * 2 - 1;
    return noise * Math.exp(-time * 70);
  }
  const dur = event.dur * BEAT;
  if (time > dur + 0.08) {
    return 0;
  }
  const attack = Math.min(1, time / 0.01);
  const decay = event.kind === 'bass' ? Math.exp(-time * 7.5) : Math.exp(-time * 5.4);
  const phase = 2 * Math.PI * event.freq * time;
  const sine = Math.sin(phase);
  if (event.kind === 'bass') {
    return sine * attack * decay;
  }
  const tri = (2 * Math.abs(2 * ((event.freq * time) % 1) - 1) - 1) * 0.28;
  return (sine * 0.72 + tri) * attack * decay;
}

let cached: Float32Array | null = null;

export function getSplashPcm() {
  if (cached) {
    return cached;
  }
  const seconds = LOOP_BEATS * BEAT;
  const length = Math.floor(seconds * SAMPLE_RATE);
  const pcm = new Float32Array(length);
  SCORE.forEach((event) => {
    const start = Math.floor(event.at * BEAT * SAMPLE_RATE);
    const span = Math.floor((event.dur * BEAT + 0.2) * SAMPLE_RATE);
    for (let i = 0; i < span; i += 1) {
      const idx = start + i;
      if (idx >= length) {
        break;
      }
      pcm[idx] += sampleAt(event, i / SAMPLE_RATE, idx) * event.gain;
    }
  });

  let peak = 0.0001;
  for (let i = 0; i < length; i += 1) {
    peak = Math.max(peak, Math.abs(pcm[i]));
  }
  const norm = 0.9 / peak;
  const fade = Math.floor(0.01 * SAMPLE_RATE);
  for (let i = 0; i < length; i += 1) {
    let edge = 1;
    if (i < fade) {
      edge = i / fade;
    } else if (i > length - fade) {
      edge = (length - i) / fade;
    }
    pcm[i] *= norm * edge;
  }
  cached = pcm;
  return pcm;
}
