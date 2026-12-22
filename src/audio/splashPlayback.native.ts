import { createAudioPlayer, setAudioModeAsync, setIsAudioActiveAsync } from 'expo-audio';

export type SplashHandle = {
  unlock: () => void;
  stop: () => void;
};

/** Same soft piano loop as in-game default — avoids the old synth sting. */
const SOURCE = require('../../assets/audio/calm-soft-piano.mp3');

export async function startSplashPlayback(
  volume: number,
  onBlocked: (blocked: boolean) => void,
): Promise<SplashHandle> {
  onBlocked(false);
  if (volume <= 0.001) {
    return { unlock: () => undefined, stop: () => undefined };
  }
  await setIsAudioActiveAsync(true);
  await setAudioModeAsync({
    playsInSilentMode: true,
    shouldPlayInBackground: false,
    interruptionMode: 'mixWithOthers',
  });
  const player = createAudioPlayer(SOURCE);
  player.loop = true;
  player.volume = Math.min(0.38, Math.max(0.12, volume * 0.82));
  player.play();
  return {
    unlock: () => {
      player.play();
    },
    stop: () => {
      try {
        player.pause();
        player.release();
      } catch {
        /* already released */
      }
    },
  };
}