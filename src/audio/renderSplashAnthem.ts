/** Soft splash bed — slow bells and pad. No drums; meant to loop quietly. */

export const SAMPLE_RATE = 44100;
export const SPLASH_BPM = 72;

const BEAT = 60 / SPLASH_BPM;
const LOOP_BEATS = 16;

type Kind = 'bell' | 'pad';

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

/** C major / gentle open fifths — sparse, unhurried. */
const MELODY: Array<[number, number, number]> = [
  [0, 72, 2.4],
  [4, 76, 2.4],
  [8, 74, 2.6],
  [12, 72, 2.4],
];

const PAD: Array<[number, number, number]> = [
  [0, 48, 8],
  [8, 43, 8],
];

function buildScore(): Event[] {
  const events: Event[] = [];
  MELODY.forEach(([at, note, dur]) => {
    events.push(ev(at, dur, note, 0.22, 'bell'));
  });
  PAD.forEach(([at, note, dur]) => {
    events.push(ev(at, dur, note, 0.09, 'pad'));
  });
  return events;
}

const SCORE = buildScore();

function sampleAt(event: Event, time: number) {
  if (time < 0) {
    return 0;
  }
  const dur = event.dur * BEAT;
  if (time > dur + 0.25) {
    return 0;
  }
  const phase = 2 * Math.PI * event.freq * time;
  const sine = Math.sin(phase);
  if (event.kind === 'pad') {
    const attack = Math.min(1, time / 0.35);
    const decay = Math.exp(-time * 0.55);
    const fifth = Math.sin(phase * 1.5) * 0.08;
    return (sine * 0.85 + fifth) * attack * decay;
  }
  const attack = Math.min(1, time / 0.02);
  const decay = Math.exp(-time * 2.4);
  const shimmer = Math.sin(phase * 2) * 0.1;
  return (sine * 0.82 + shimmer) * attack * decay;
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
    const span = Math.floor((event.dur * BEAT + 0.35) * SAMPLE_RATE);
    for (let i = 0; i < span; i += 1) {
      const idx = start + i;
      if (idx >= length) {
        break;
      }
      pcm[idx] += sampleAt(event, i / SAMPLE_RATE) * event.gain;
    }
  });

  let peak = 0.0001;
  for (let i = 0; i < length; i += 1) {
    peak = Math.max(peak, Math.abs(pcm[i]));
  }
  const norm = 0.75 / peak;
  const fade = Math.floor(0.04 * SAMPLE_RATE);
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