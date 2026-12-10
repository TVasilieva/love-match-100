import { createAudioPlayer, setAudioModeAsync, setIsAudioActiveAsync } from 'expo-audio';

export type SplashHandle = {
  unlock: () => void;
  stop: () => void;
};

const SOURCE = require('../../assets/audio/splash-anthem.wav');

/** Phone: the same sting, pre-rendered so it starts with the logo. */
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
  player.volume = Math.min(0.5, Math.max(0.16, volume));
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
