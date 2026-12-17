import { useEffect, useRef, useState } from 'react';

const MIN_MS = 5600;
const FINISH_MS = 420;

/**
 * Theatrical load: the bar keeps moving even when the app is already ready,
 * then snaps to 100 once both the minimum beat and the real boot are done.
 * `loop` replays the fill for Storybook.
 */
export function useInitialProgress(ready: boolean, loop: boolean) {
  const readyRef = useRef(ready);
  readyRef.current = ready;
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let frame = 0;
    const started =
      typeof performance !== 'undefined' && typeof performance.now === 'function'
        ? performance.now()
        : Date.now();
    let finishFrom = 0;
    let finishAt = 0;

    const tick = (now: number) => {
      if (loop) {
        const cycle = (now - started) % (MIN_MS + 420);
        if (cycle >= MIN_MS) {
          setProgress(1);
        } else {
          const t = cycle / MIN_MS;
          setProgress(1 - (1 - t) ** 2.2);
        }
        frame = requestAnimationFrame(tick);
        return;
      }

      if (!finishAt) {
        const elapsed = now - started;
        const t = Math.min(1, elapsed / MIN_MS);
        const eased = 1 - (1 - t) ** 2.2;
        if (readyRef.current && elapsed >= MIN_MS) {
          finishFrom = eased * 0.92;
          finishAt = now;
        } else if (!readyRef.current && elapsed > MIN_MS) {
          const extra = elapsed - MIN_MS;
          setProgress(0.9 + (1 - Math.exp(-extra / 2600)) * 0.07);
        } else {
          setProgress(eased * (readyRef.current ? 0.92 : 0.9));
        }
      }

      if (finishAt) {
        const ft = Math.min(1, (now - finishAt) / FINISH_MS);
        setProgress(finishFrom + (1 - finishFrom) * (1 - (1 - ft) ** 2));
        if (ft >= 1) {
          setProgress(1);
          setDone(true);
          return;
        }
      }
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [loop]);

  return { progress, done };
}
