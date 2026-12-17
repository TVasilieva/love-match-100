import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { InteractionManager, Platform } from 'react-native';
import { startSplashPlayback } from '../audio/splashPlayback';

const VOLUME_KEY = 'lm100.music.volume';

/**
 * Catchy splash sting. Stays silent only when the listener turned music off.
 * On the web, a tap unlocks it if the browser blocked autoplay.
 * On native, wait for first paint so audio init cannot kill cold start.
 */
export function useSplashAnthem(active: boolean) {
  const [blocked, setBlocked] = useState(false);
  const unlockRef = useRef<() => void>(() => undefined);

  const unlock = useCallback(() => {
    unlockRef.current();
    setBlocked(false);
  }, []);

  useEffect(() => {
    if (!active) {
      return undefined;
    }
    let stopped = false;
    let stop = () => undefined as void;
    let cancelInteraction: { cancel: () => void } | undefined;

    const run = async () => {
      let volume = 0.26;
      try {
        const raw = await AsyncStorage.getItem(VOLUME_KEY);
        if (raw != null) {
          const saved = Number(raw);
          if (Number.isFinite(saved) && saved <= 0.001) {
            return;
          }
          if (Number.isFinite(saved)) {
            volume = Math.min(0.42, Math.max(0.18, saved * 0.72));
          }
        }
      } catch {
        volume = 0.26;
      }
      if (stopped) {
        return;
      }
      try {
        const handle = await Promise.resolve(
          startSplashPlayback(volume, (value) => {
            if (!stopped) {
              setBlocked(value);
            }
          }),
        );
        if (stopped) {
          handle.stop();
          return;
        }
        unlockRef.current = handle.unlock;
        stop = handle.stop;
      } catch {
        if (!stopped) {
          setBlocked(false);
        }
      }
    };

    if (Platform.OS === 'web') {
      void run();
    } else {
      cancelInteraction = InteractionManager.runAfterInteractions(() => {
        if (!stopped) {
          void run();
        }
      });
    }

    return () => {
      stopped = true;
      cancelInteraction?.cancel();
      stop();
    };
  }, [active]);

  return { blocked, unlock };
}
