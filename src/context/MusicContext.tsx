import {
  AudioPlayer,
  AudioSource,
  createAudioPlayer,
  setAudioModeAsync,
  setIsAudioActiveAsync,
} from 'expo-audio';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BUILT_IN_TRACKS, DEFAULT_TRACK_ID, DEFAULT_VOLUME, MusicTrackDef } from '../audio/tracks';
import {
  CUSTOM_TRACK_LIMIT,
  isRemoteAudioUri,
  validateCustomAudio,
} from '../utils/validation';

const KEYS = {
  volume: 'lm100.music.volume',
  sfxVolume: 'lm100.sfx.volume',
  trackId: 'lm100.music.trackId',
  custom: 'lm100.music.custom',
};

const DEFAULT_SFX_VOLUME = 0.9;

export type CustomTrack = {
  id: string;
  title: string;
  uri: string;
};

type MusicContextValue = {
  ready: boolean;
  /** Derived: musicVolume > 0 */
  enabled: boolean;
  /** Derived: sfxVolume > 0 */
  sfxEnabled: boolean;
  volume: number;
  sfxVolume: number;
  trackId: string;
  builtInTracks: MusicTrackDef[];
  customTracks: CustomTrack[];
  needsUnlock: boolean;
  statusText: string | null;
  audioAvailable: boolean;
  setVolume: (value: number) => Promise<void>;
  setSfxVolume: (value: number) => Promise<void>;
  selectTrack: (id: string) => Promise<void>;
  addCustomTrack: (uri: string, title?: string) => Promise<void>;
  removeCustomTrack: (id: string) => Promise<void>;
  unlockAndPlay: () => Promise<void>;
  playKeyClick: (overrideVolume?: number) => void;
  playMatchChime: (overrideVolume?: number) => void;
};

const MusicContext = createContext<MusicContextValue | undefined>(undefined);

function sourceForId(trackId: string, custom: CustomTrack[]): AudioSource | null {
  const builtIn = BUILT_IN_TRACKS.find((track) => track.id === trackId);
  if (builtIn) {
    return builtIn.source;
  }
  const customTrack = custom.find((track) => track.id === trackId);
  if (customTrack) {
    return { uri: customTrack.uri };
  }
  return BUILT_IN_TRACKS[0]?.source ?? null;
}

const CLICK_SOURCE = require('../../assets/audio/click.wav');
const MATCH_SOURCE = require('../../assets/audio/match.wav');
const CLICK_POOL_SIZE = 4;
const MATCH_POOL_SIZE = 2;

let webAudioCtx: AudioContext | null = null;

function ensureWebAudioCtx(): AudioContext | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return null;
  }
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) {
      return null;
    }
    if (!webAudioCtx) {
      webAudioCtx = new Ctx();
    }
    return webAudioCtx;
  } catch {
    return null;
  }
}

function playWebClick(volume: number) {
  if (volume <= 0) {
    return;
  }
  const ctx = ensureWebAudioCtx();
  if (!ctx) {
    return;
  }
  const fire = () => {
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.value = Math.min(1, Math.max(0.45, volume));
    master.connect(ctx.destination);

    // One fixed sine, gone in ~15ms. A falling second tone read as a laser shot.
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1800, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.5, now + 0.001);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.016);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + 0.02);
  };
  if (ctx.state === 'suspended') {
    void ctx.resume().then(fire).catch(() => undefined);
  } else {
    fire();
  }
}

function playWebMatchChime(volume: number) {
  if (volume <= 0) {
    return;
  }
  const ctx = ensureWebAudioCtx();
  if (!ctx) {
    return;
  }
  const fire = () => {
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.value = Math.min(1, Math.max(0.35, volume * 0.85));
    master.connect(ctx.destination);

    const tones = [
      { freq: 1046.5, start: 0, dur: 0.14 },
      { freq: 1318.5, start: 0.05, dur: 0.16 },
    ];
    tones.forEach(({ freq, start, dur }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + start);
      gain.gain.setValueAtTime(0.0001, now + start);
      gain.gain.exponentialRampToValueAtTime(0.45, now + start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.02);
    });
  };
  if (ctx.state === 'suspended') {
    void ctx.resume().then(fire).catch(() => undefined);
  } else {
    fire();
  }
}

function playPooled(
  pool: AudioPlayer[],
  indexRef: { current: number },
  volume: number,
  fallback: () => void,
) {
  const player = pool.length ? pool[indexRef.current % pool.length] : null;
  indexRef.current += 1;
  if (!player) {
    fallback();
    return;
  }
  try {
    player.volume = Math.min(1, Math.max(0.4, volume));
    const start = () => {
      try {
        player.play();
      } catch {
        /* ignore */
      }
    };
    void player.seekTo(0).then(start).catch(start);
  } catch {
    fallback();
  }
}

export function MusicProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [volume, setVolumeState] = useState(DEFAULT_VOLUME);
  const [sfxVolume, setSfxVolumeState] = useState(DEFAULT_SFX_VOLUME);
  const [trackId, setTrackId] = useState<string>(DEFAULT_TRACK_ID);
  const [customTracks, setCustomTracks] = useState<CustomTrack[]>([]);
  const [needsUnlock, setNeedsUnlock] = useState(false);
  const [statusText, setStatusText] = useState<string | null>(null);
  const [audioAvailable, setAudioAvailable] = useState(true);

  const playerRef = useRef<AudioPlayer | null>(null);
  const clickPoolRef = useRef<AudioPlayer[]>([]);
  const clickIndexRef = useRef(0);
  const matchPoolRef = useRef<AudioPlayer[]>([]);
  const matchIndexRef = useRef(0);
  const volumeRef = useRef(DEFAULT_VOLUME);
  const sfxVolumeRef = useRef(DEFAULT_SFX_VOLUME);
  const trackIdRef = useRef<string>(DEFAULT_TRACK_ID);
  const customRef = useRef<CustomTrack[]>([]);

  const enabled = volume > 0.001;
  const sfxEnabled = sfxVolume > 0.001;

  const ensureAudioSession = useCallback(async () => {
    await setIsAudioActiveAsync(true);
    await setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: false,
      // Mix so short key clicks are not silenced by looping BGM.
      interruptionMode: 'mixWithOthers',
    });
  }, []);

  const stopPlayback = useCallback(() => {
    const player = playerRef.current;
    playerRef.current = null;
    if (!player) {
      return;
    }
    try {
      player.pause();
      player.release();
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    // Preload pools so short SFX play immediately (create+play+release was silent).
    const clickPool: AudioPlayer[] = [];
    const matchPool: AudioPlayer[] = [];
    try {
      for (let i = 0; i < CLICK_POOL_SIZE; i += 1) {
        const clickPlayer = createAudioPlayer(CLICK_SOURCE);
        clickPlayer.volume = 1;
        clickPool.push(clickPlayer);
      }
      clickPoolRef.current = clickPool;
    } catch {
      clickPoolRef.current = [];
    }
    try {
      for (let i = 0; i < MATCH_POOL_SIZE; i += 1) {
        const matchPlayer = createAudioPlayer(MATCH_SOURCE);
        matchPlayer.volume = 1;
        matchPool.push(matchPlayer);
      }
      matchPoolRef.current = matchPool;
    } catch {
      matchPoolRef.current = [];
    }
    void ensureAudioSession().catch(() => undefined);
    return () => {
      clickPoolRef.current = [];
      matchPoolRef.current = [];
      [...clickPool, ...matchPool].forEach((sfxPlayer) => {
        try {
          sfxPlayer.release();
        } catch {
          /* ignore */
        }
      });
    };
  }, [ensureAudioSession]);

  const startPlayback = useCallback(async () => {
    const source = sourceForId(trackIdRef.current, customRef.current);
    if (!source || volumeRef.current <= 0.001) {
      stopPlayback();
      return;
    }
    stopPlayback();
    try {
      await ensureAudioSession();
      const player = createAudioPlayer(source);
      player.loop = true;
      player.volume = volumeRef.current;
      player.play();
      playerRef.current = player;
      setAudioAvailable(true);
      setNeedsUnlock(false);
      setStatusText(null);
    } catch {
      setAudioAvailable(false);
      setNeedsUnlock(Platform.OS === 'web');
      setStatusText('playback_failed');
    }
  }, [ensureAudioSession, stopPlayback]);

  useEffect(() => {
    volumeRef.current = volume;
    if (playerRef.current) {
      playerRef.current.volume = volume;
    }
    if (volume <= 0.001) {
      stopPlayback();
    }
  }, [stopPlayback, volume]);

  useEffect(() => {
    sfxVolumeRef.current = sfxVolume;
  }, [sfxVolume]);

  useEffect(() => {
    trackIdRef.current = trackId;
  }, [trackId]);

  useEffect(() => {
    customRef.current = customTracks;
  }, [customTracks]);

  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem(KEYS.volume),
      AsyncStorage.getItem(KEYS.sfxVolume),
      AsyncStorage.getItem(KEYS.trackId),
      AsyncStorage.getItem(KEYS.custom),
      AsyncStorage.getItem('lm100.music.enabled'),
      AsyncStorage.getItem('lm100.sfx.enabled'),
    ])
      .then(([volumeRaw, sfxVolRaw, trackRaw, customRaw, enabledLegacy, sfxLegacy]) => {
        let nextVolume = volumeRaw ? Number(volumeRaw) : DEFAULT_VOLUME;
        if (!Number.isFinite(nextVolume)) {
          nextVolume = DEFAULT_VOLUME;
        }
        // Legacy: explicit off used to be a boolean flag.
        if (enabledLegacy === '0' && !volumeRaw) {
          nextVolume = 0;
        }

        let nextSfx = sfxVolRaw ? Number(sfxVolRaw) : DEFAULT_SFX_VOLUME;
        if (!Number.isFinite(nextSfx)) {
          nextSfx = DEFAULT_SFX_VOLUME;
        }
        if (sfxLegacy === '0' && !sfxVolRaw) {
          nextSfx = 0;
        }

        let nextTrack = trackRaw ?? DEFAULT_TRACK_ID;
        let nextCustom: CustomTrack[] = [];
        let rawCustomCount = 0;
        if (customRaw) {
          try {
            const parsed = JSON.parse(customRaw) as CustomTrack[];
            if (Array.isArray(parsed)) {
              rawCustomCount = parsed.length;
              // Drop remote URL leftovers; keep local URIs even if extension is missing in cache paths.
              nextCustom = parsed.filter(
                (track) =>
                  track &&
                  typeof track.uri === 'string' &&
                  typeof track.id === 'string' &&
                  typeof track.title === 'string' &&
                  track.uri.trim().length > 0 &&
                  !isRemoteAudioUri(track.uri),
              );
            }
          } catch {
            nextCustom = [];
            rawCustomCount = -1;
          }
        }
        if (rawCustomCount !== nextCustom.length) {
          void AsyncStorage.setItem(KEYS.custom, JSON.stringify(nextCustom));
        }
        if (
          nextTrack.startsWith('custom-') &&
          !nextCustom.some((track) => track.id === nextTrack)
        ) {
          nextTrack = DEFAULT_TRACK_ID;
          void AsyncStorage.setItem(KEYS.trackId, nextTrack);
        }

        nextVolume = Math.min(1, Math.max(0, nextVolume));
        nextSfx = Math.min(1, Math.max(0, nextSfx));

        setVolumeState(nextVolume);
        setSfxVolumeState(nextSfx);
        setTrackId(nextTrack);
        setCustomTracks(nextCustom);
        volumeRef.current = nextVolume;
        sfxVolumeRef.current = nextSfx;
        trackIdRef.current = nextTrack;
        customRef.current = nextCustom;

        if (nextVolume > 0.001) {
          if (Platform.OS === 'web') {
            setNeedsUnlock(true);
          } else {
            startPlayback();
          }
        }
      })
      .finally(() => setReady(true));

    return () => {
      stopPlayback();
    };
  }, [startPlayback, stopPlayback]);

  const setVolume = useCallback(
    async (value: number) => {
      const clamped = Math.min(1, Math.max(0, value));
      setVolumeState(clamped);
      volumeRef.current = clamped;
      await AsyncStorage.setItem(KEYS.volume, String(clamped));
      if (clamped <= 0.001) {
        setNeedsUnlock(false);
        stopPlayback();
        return;
      }
      if (!playerRef.current) {
        await startPlayback();
      } else {
        playerRef.current.volume = clamped;
      }
    },
    [startPlayback, stopPlayback],
  );

  const setSfxVolume = useCallback(async (value: number) => {
    const clamped = Math.min(1, Math.max(0, value));
    setSfxVolumeState(clamped);
    sfxVolumeRef.current = clamped;
    await AsyncStorage.setItem(KEYS.sfxVolume, String(clamped));
  }, []);

  const selectTrack = useCallback(
    async (id: string) => {
      setTrackId(id);
      trackIdRef.current = id;
      await AsyncStorage.setItem(KEYS.trackId, id);
      if (volumeRef.current > 0.001) {
        await startPlayback();
      }
    },
    [startPlayback],
  );

  const addCustomTrack = useCallback(
    async (uri: string, title?: string) => {
      const checked = validateCustomAudio({
        uri,
        title,
        currentCount: customRef.current.length,
      });
      if (Object.keys(checked.errors).length) {
        throw new Error(checked.errors.audio ?? 'validation.audioType');
      }
      if (customRef.current.length >= CUSTOM_TRACK_LIMIT) {
        throw new Error('validation.audioLimit');
      }
      const track: CustomTrack = {
        id: `custom-${Date.now().toString(36)}`,
        title: checked.title,
        uri: checked.uri,
      };
      const next = [...customRef.current, track];
      setCustomTracks(next);
      customRef.current = next;
      await AsyncStorage.setItem(KEYS.custom, JSON.stringify(next));
      await selectTrack(track.id);
    },
    [selectTrack],
  );

  const removeCustomTrack = useCallback(
    async (id: string) => {
      const next = customRef.current.filter((track) => track.id !== id);
      setCustomTracks(next);
      customRef.current = next;
      await AsyncStorage.setItem(KEYS.custom, JSON.stringify(next));
      if (trackIdRef.current === id) {
        await selectTrack(DEFAULT_TRACK_ID);
      }
    },
    [selectTrack],
  );

  const unlockAndPlay = useCallback(async () => {
    ensureWebAudioCtx()?.resume().catch(() => undefined);
    if (volumeRef.current <= 0.001) {
      await setVolume(DEFAULT_VOLUME);
      return;
    }
    await startPlayback();
  }, [setVolume, startPlayback]);

  const playKeyClick = useCallback((overrideVolume?: number) => {
    const level =
      typeof overrideVolume === 'number' ? overrideVolume : sfxVolumeRef.current;
    if (level <= 0.001) {
      return;
    }

    // Web: synthesized click is reliable in the same user gesture.
    if (Platform.OS === 'web') {
      playWebClick(level);
    } else {
      playPooled(clickPoolRef.current, clickIndexRef, level, () => {
        try {
          const oneShot = createAudioPlayer(CLICK_SOURCE);
          oneShot.volume = Math.min(1, Math.max(0.55, level));
          oneShot.play();
          setTimeout(() => {
            try {
              oneShot.release();
            } catch {
              /* ignore */
            }
          }, 500);
        } catch {
          /* ignore */
        }
      });
    }

    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const Haptics = require('expo-haptics') as typeof import('expo-haptics');
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    } catch {
      /* ignore */
    }
  }, []);

  const playMatchChime = useCallback((overrideVolume?: number) => {
    const level =
      typeof overrideVolume === 'number' ? overrideVolume : sfxVolumeRef.current;
    if (level <= 0.001) {
      return;
    }

    if (Platform.OS === 'web') {
      playWebMatchChime(level);
    } else {
      playPooled(matchPoolRef.current, matchIndexRef, level, () => {
        try {
          const oneShot = createAudioPlayer(MATCH_SOURCE);
          oneShot.volume = Math.min(1, Math.max(0.4, level));
          oneShot.play();
          setTimeout(() => {
            try {
              oneShot.release();
            } catch {
              /* ignore */
            }
          }, 600);
        } catch {
          playWebMatchChime(level);
        }
      });
    }

    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const Haptics = require('expo-haptics') as typeof import('expo-haptics');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    } catch {
      /* ignore */
    }
  }, []);

  const value = useMemo<MusicContextValue>(
    () => ({
      ready,
      enabled,
      sfxEnabled,
      volume,
      sfxVolume,
      trackId,
      builtInTracks: BUILT_IN_TRACKS,
      customTracks,
      needsUnlock,
      statusText,
      audioAvailable,
      setVolume,
      setSfxVolume,
      selectTrack,
      addCustomTrack,
      removeCustomTrack,
      unlockAndPlay,
      playKeyClick,
      playMatchChime,
    }),
    [
      addCustomTrack,
      audioAvailable,
      customTracks,
      enabled,
      needsUnlock,
      playKeyClick,
      playMatchChime,
      ready,
      removeCustomTrack,
      selectTrack,
      setSfxVolume,
      setVolume,
      sfxEnabled,
      sfxVolume,
      statusText,
      trackId,
      unlockAndPlay,
      volume,
    ],
  );

  return <MusicContext.Provider value={value}>{children}</MusicContext.Provider>;
}

export function useMusic() {
  const ctx = useContext(MusicContext);
  if (!ctx) {
    throw new Error('useMusic must be used inside MusicProvider');
  }
  return ctx;
}
