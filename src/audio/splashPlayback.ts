import { getSplashPcm, SAMPLE_RATE } from './renderSplashAnthem';

export type SplashHandle = {
  unlock: () => void;
  stop: () => void;
};

/** Web + Storybook: synthesized loop. Browsers may wait for a tap. */
export function startSplashPlayback(
  volume: number,
  onBlocked: (blocked: boolean) => void,
): SplashHandle {
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx || volume <= 0.001) {
    onBlocked(false);
    return { unlock: () => undefined, stop: () => undefined };
  }

  const ctx = new Ctx();
  const pcm = getSplashPcm();
  const buffer = ctx.createBuffer(1, pcm.length, SAMPLE_RATE);
  buffer.getChannelData(0).set(pcm);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const gain = ctx.createGain();
  const level = Math.min(0.45, Math.max(0.14, volume));
  gain.gain.value = 0.0001;
  source.connect(gain);
  gain.connect(ctx.destination);
  source.start();

  const fadeIn = () => {
    const now = ctx.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
    gain.gain.exponentialRampToValueAtTime(level, now + 0.28);
  };

  const publish = () => {
    onBlocked(ctx.state === 'suspended');
  };

  const unlock = () => {
    void ctx.resume().then(() => {
      publish();
      if (ctx.state === 'running') {
        fadeIn();
      }
    });
  };

  publish();
  if (ctx.state === 'running') {
    fadeIn();
  } else {
    unlock();
  }

  return {
    unlock,
    stop: () => {
      try {
        source.stop();
      } catch {
        /* already stopped */
      }
      void ctx.close().catch(() => undefined);
    },
  };
}
