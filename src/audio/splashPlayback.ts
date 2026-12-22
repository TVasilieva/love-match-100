import { createAudioPlayer, setAudioModeAsync, setIsAudioActiveAsync } from 'expo-audio';

export type SplashHandle = {
  unlock: () => void;
  stop: () => void;
};

const SOURCE = require('../../assets/audio/calm-soft-piano.mp3');

/** Web: same piano bed as native (no synthesized loop). */
export function startSplashPlayback(
  volume: number,
  onBlocked: (blocked: boolean) => void,
): SplashHandle {
  onBlocked(false);
  if (volume <= 0.001) {
    return { unlock: () => undefined, stop: () => undefined };
  }

  let player: ReturnType<typeof createAudioPlayer> | null = null;
  let stopped = false;

  const boot = async () => {
    try {
      await setIsAudioActiveAsync(true);
      await setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: false,
        interruptionMode: 'mixWithOthers',
      });
      player = createAudioPlayer(SOURCE);
      player.loop = true;
      player.volume = Math.min(0.38, Math.max(0.12, volume * 0.82));
      player.play();
      if (!stopped) {
        onBlocked(false);
      }
    } catch {
      if (!stopped) {
        onBlocked(true);
      }
    }
  };

  void boot();

  return {
    unlock: () => {
      void setIsAudioActiveAsync(true)
        .then(() => player?.play())
        .catch(() => undefined);
    },
    stop: () => {
      stopped = true;
      if (!player) {
        return;
      }
      try {
        player.pause();
        player.release();
      } catch {
        /* already released */
      }
      player = null;
    },
  };
}