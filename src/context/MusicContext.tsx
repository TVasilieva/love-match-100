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
import {
  BUILT_IN_TRACKS,
  DEFAULT_TRACK_ID,
  DEFAULT_VOLUME,
  isKnownTrackId,
  MusicTrackDef,
} from '../audio/tracks';
import {
  CUSTOM_TRACK_LIMIT,
  isRemoteAudioUri,
  validateCustomAudio,
} from '../utils/validation';

const KEYS = {
  volume: 'lm100.music.volume',
  lastVolume: 'lm100.music.lastVolume',
  sfxVolume: 'lm100.sfx.volume',
  lastSfxVolume: 'lm100.sfx.lastVolume',
  haptics: 'lm100.haptics.enabled',
  trackId: 'lm100.music.trackId',
  /** One-time: old installs defaulted to night-calm; piano is the new default. */
  legacyNightDefaultCleared: 'lm100.music.legacyNightDefaultCleared',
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
  hapticsEnabled: boolean;
  trackId: string;
  builtInTracks: MusicTrackDef[];
  customTracks: CustomTrack[];
  needsUnlock: boolean;
  statusText: string | null;
  audioAvailable: boolean;
  setVolume: (value: number) => Promise<void>;
  setSfxVolume: (value: number) => Promise<void>;
  setHapticsEnabled: (value: boolean) => Promise<void>;
  muteMusic: () => Promise<void>;
  unmuteMusic: () => Promise<void>;
  selectTrack: (id: string) => Promise<void>;
  addCustomTrack: (uri: string, title?: string) => Promise<void>;
  removeCustomTrack: (id: string) => Promise<void>;
  unlockAndPlay: () => Promise<void>;
  playKeyClick: (overrideVolume?: number) => void;
  playMatchChime: (overrideVolume?: number) => void;
  shutdownForExit: () => Promise<void>;
};

type MusicActions = Pick<
  MusicContextValue,
  | 'setVolume'
  | 'setSfxVolume'
  | 'setHapticsEnabled'
  | 'muteMusic'
  | 'unmuteMusic'
  | 'selectTrack'
  | 'addCustomTrack'
  | 'removeCustomTrack'
  | 'unlockAndPlay'
  | 'playKeyClick'
  | 'playMatchChime'
  | 'shutdownForExit'
>;

type MusicState = Omit<MusicContextValue, keyof MusicActions>;

const MusicContext = createContext<MusicState | undefined>(undefined);
const MusicActionsContext = createContext<MusicActions | undefined>(undefined);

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

let hapticsModule: typeof import('expo-haptics') | null | undefined;

function loadHaptics() {
  if (hapticsModule !== undefined) {
    return hapticsModule;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    hapticsModule = require('expo-haptics') as typeof import('expo-haptics');
  } catch {
    hapticsModule = null;
  }
  return hapticsModule;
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
  const [hapticsEnabled, setHapticsEnabledState] = useState(true);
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
  const lastVolumeRef = useRef(DEFAULT_VOLUME);
  const sfxVolumeRef = useRef(DEFAULT_SFX_VOLUME);
  const lastSfxVolumeRef = useRef(DEFAULT_SFX_VOLUME);
  const hapticsEnabledRef = useRef(true);
  const trackIdRef = useRef<string>(DEFAULT_TRACK_ID);
  const customRef = useRef<CustomTrack[]>([]);
  const volumePersistTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sfxPersistTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const enabled = volume > 0.001;
  const sfxEnabled = sfxVolume > 0.001;

  const playerTrackRef = useRef<string | null>(null);
  const sessionRef = useRef<Promise<void> | null>(null);

  const ensureAudioSession = useCallback(() => {
    if (!sessionRef.current) {
      sessionRef.current = (async () => {
        await setIsAudioActiveAsync(true);
        await setAudioModeAsync({
          playsInSilentMode: true,
          shouldPlayInBackground: false,
          // Mix so short key clicks are not silenced by looping BGM.
          interruptionMode: 'mixWithOthers',
        });
      })().catch((error) => {
        sessionRef.current = null;
        throw error;
      });
    }
    return sessionRef.current;
  }, []);

  const stopPlayback = useCallback(() => {
    const player = playerRef.current;
    playerRef.current = null;
    playerTrackRef.current = null;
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

  const shutdownForExit = useCallback(async () => {
    stopPlayback();
    try {
      await setIsAudioActiveAsync(false);
    } catch {
      /* ignore */
    }
  }, [stopPlayback]);

  /** Keeps the loaded player so turning music back on is instant. */
  const pausePlayback = useCallback(() => {
    try {
      playerRef.current?.pause();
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

  const startPlayback = useCallback(
    async (play = true) => {
      const source = sourceForId(trackIdRef.current, customRef.current);
      if (!source) {
        stopPlayback();
        return;
      }
      const shouldPlay = play && volumeRef.current > 0.001;
      const existing = playerRef.current;
      if (existing && playerTrackRef.current === trackIdRef.current) {
        try {
          existing.volume = volumeRef.current;
          if (shouldPlay) {
            existing.play();
          }
          return;
        } catch {
          stopPlayback();
        }
      }
      stopPlayback();
      try {
        const player = createAudioPlayer(source);
        player.loop = true;
        player.volume = volumeRef.current;
        playerRef.current = player;
        playerTrackRef.current = trackIdRef.current;
        if (shouldPlay) {
          void ensureAudioSession().catch(() => undefined);
          player.play();
        }
        setAudioAvailable(true);
        setNeedsUnlock(false);
        setStatusText(null);
      } catch {
        setAudioAvailable(false);
        setNeedsUnlock(Platform.OS === 'web');
        setStatusText('playback_failed');
      }
    },
    [ensureAudioSession, stopPlayback],
  );

  useEffect(() => {
    volumeRef.current = volume;
    if (playerRef.current) {
      playerRef.current.volume = volume;
    }
    if (volume <= 0.001) {
      pausePlayback();
    }
  }, [pausePlayback, volume]);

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
      AsyncStorage.getItem(KEYS.lastVolume),
      AsyncStorage.getItem(KEYS.sfxVolume),
      AsyncStorage.getItem(KEYS.lastSfxVolume),
      AsyncStorage.getItem(KEYS.haptics),
      AsyncStorage.getItem(KEYS.trackId),
      AsyncStorage.getItem(KEYS.legacyNightDefaultCleared),
      AsyncStorage.getItem(KEYS.custom),
      AsyncStorage.getItem('lm100.music.enabled'),
      AsyncStorage.getItem('lm100.sfx.enabled'),
    ])
      .then(([volumeRaw, lastVolumeRaw, sfxVolRaw, lastSfxRaw, hapticsRaw, trackRaw, legacyNightRaw, customRaw, enabledLegacy, sfxLegacy]) => {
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
        if (nextTrack === 'night-calm' && legacyNightRaw !== '1') {
          nextTrack = DEFAULT_TRACK_ID;
          void AsyncStorage.setItem(KEYS.legacyNightDefaultCleared, '1');
          void AsyncStorage.setItem(KEYS.trackId, nextTrack);
        }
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
        if (!isKnownTrackId(nextTrack, nextCustom.map((track) => track.id))) {
          nextTrack = DEFAULT_TRACK_ID;
          void AsyncStorage.setItem(KEYS.trackId, nextTrack);
        }

        nextVolume = Math.min(1, Math.max(0, nextVolume));
        nextSfx = Math.min(1, Math.max(0, nextSfx));
        let nextLastVolume = lastVolumeRaw ? Number(lastVolumeRaw) : DEFAULT_VOLUME;
        if (!Number.isFinite(nextLastVolume) || nextLastVolume <= 0.001) {
          nextLastVolume = nextVolume > 0.001 ? nextVolume : DEFAULT_VOLUME;
        }
        let nextLastSfx = lastSfxRaw ? Number(lastSfxRaw) : DEFAULT_SFX_VOLUME;
        if (!Number.isFinite(nextLastSfx) || nextLastSfx <= 0.001) {
          nextLastSfx = nextSfx > 0.001 ? nextSfx : DEFAULT_SFX_VOLUME;
        }
        const nextHaptics = hapticsRaw !== '0';

        setVolumeState(nextVolume);
        setSfxVolumeState(nextSfx);
        setHapticsEnabledState(nextHaptics);
        setTrackId(nextTrack);
        setCustomTracks(nextCustom);
        volumeRef.current = nextVolume;
        lastVolumeRef.current = nextLastVolume;
        sfxVolumeRef.current = nextSfx;
        lastSfxVolumeRef.current = nextLastSfx;
        hapticsEnabledRef.current = nextHaptics;
        trackIdRef.current = nextTrack;
        customRef.current = nextCustom;

        if (Platform.OS === 'web') {
          if (nextVolume > 0.001) {
            setNeedsUnlock(true);
          }
        } else {
          void startPlayback(nextVolume > 0.001);
        }
      })
      .finally(() => setReady(true));

    return () => {
      stopPlayback();
    };
  }, [startPlayback, stopPlayback]);

  const persistVolume = useCallback(() => {
    void AsyncStorage.multiSet([
      [KEYS.volume, String(volumeRef.current)],
      [KEYS.lastVolume, String(lastVolumeRef.current)],
    ]).catch(() => undefined);
  }, []);

  const persistSfxVolume = useCallback(() => {
    void AsyncStorage.multiSet([
      [KEYS.sfxVolume, String(sfxVolumeRef.current)],
      [KEYS.lastSfxVolume, String(lastSfxVolumeRef.current)],
    ]).catch(() => undefined);
  }, []);

  const scheduleVolumePersist = useCallback(() => {
    if (volumePersistTimer.current) {
      clearTimeout(volumePersistTimer.current);
    }
    volumePersistTimer.current = setTimeout(() => {
      volumePersistTimer.current = null;
      persistVolume();
    }, 180);
  }, [persistVolume]);

  const scheduleSfxPersist = useCallback(() => {
    if (sfxPersistTimer.current) {
      clearTimeout(sfxPersistTimer.current);
    }
    sfxPersistTimer.current = setTimeout(() => {
      sfxPersistTimer.current = null;
      persistSfxVolume();
    }, 180);
  }, [persistSfxVolume]);

  useEffect(
    () => () => {
      if (volumePersistTimer.current) {
        clearTimeout(volumePersistTimer.current);
        persistVolume();
      }
      if (sfxPersistTimer.current) {
        clearTimeout(sfxPersistTimer.current);
        persistSfxVolume();
      }
    },
    [persistSfxVolume, persistVolume],
  );

  const setVolume = useCallback(
    async (value: number) => {
      const clamped = Math.min(1, Math.max(0, value));
      const wasOn = volumeRef.current > 0.001;
      volumeRef.current = clamped;
      if (clamped > 0.001) {
        lastVolumeRef.current = clamped;
      }
      if (clamped <= 0.001) {
        setNeedsUnlock((prev) => (prev ? false : prev));
        pausePlayback();
      } else if (playerRef.current && wasOn) {
        playerRef.current.volume = clamped;
      } else {
        void startPlayback();
      }
      setVolumeState((prev) => (prev === clamped ? prev : clamped));
      scheduleVolumePersist();
    },
    [pausePlayback, scheduleVolumePersist, startPlayback],
  );

  const setSfxVolume = useCallback(
    async (value: number) => {
      const clamped = Math.min(1, Math.max(0, value));
      sfxVolumeRef.current = clamped;
      if (clamped > 0.001) {
        lastSfxVolumeRef.current = clamped;
      }
      setSfxVolumeState((prev) => (prev === clamped ? prev : clamped));
      scheduleSfxPersist();
    },
    [scheduleSfxPersist],
  );

  const setHapticsEnabled = useCallback(async (value: boolean) => {
    hapticsEnabledRef.current = value;
    setHapticsEnabledState((prev) => (prev === value ? prev : value));
    void AsyncStorage.setItem(KEYS.haptics, value ? '1' : '0').catch(() => undefined);
    if (value) {
      const Haptics = loadHaptics();
      Haptics?.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    }
  }, []);

  const muteMusic = useCallback(async () => {
    await setVolume(0);
  }, [setVolume]);

  const unmuteMusic = useCallback(async () => {
    await setVolume(lastVolumeRef.current || DEFAULT_VOLUME);
  }, [setVolume]);

  const selectTrack = useCallback(
    async (id: string) => {
      setTrackId(id);
      trackIdRef.current = id;
      if (Platform.OS !== 'web' || volumeRef.current > 0.001) {
        await startPlayback();
      }
      void AsyncStorage.setItem(KEYS.trackId, id).catch(() => undefined);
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

  const buzzTap = () => {
    if (!hapticsEnabledRef.current) {
      return;
    }
    const Haptics = loadHaptics();
    Haptics?.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
  };

  const buzzMatch = () => {
    if (!hapticsEnabledRef.current) {
      return;
    }
    const Haptics = loadHaptics();
    Haptics?.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
  };

  const playKeyClick = useCallback((overrideVolume?: number) => {
    buzzTap();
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
  }, []);

  const playMatchChime = useCallback((overrideVolume?: number) => {
    buzzMatch();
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
  }, []);

  const state = useMemo<MusicState>(
    () => ({
      ready,
      enabled,
      sfxEnabled,
      volume,
      sfxVolume,
      hapticsEnabled,
      trackId,
      builtInTracks: BUILT_IN_TRACKS,
      customTracks,
      needsUnlock,
      statusText,
      audioAvailable,
    }),
    [
      audioAvailable,
      customTracks,
      enabled,
      hapticsEnabled,
      needsUnlock,
      ready,
      sfxEnabled,
      sfxVolume,
      statusText,
      trackId,
      volume,
    ],
  );

  const actions = useMemo<MusicActions>(
    () => ({
      setVolume,
      setSfxVolume,
      setHapticsEnabled,
      muteMusic,
      unmuteMusic,
      selectTrack,
      addCustomTrack,
      removeCustomTrack,
      unlockAndPlay,
      playKeyClick,
      playMatchChime,
      shutdownForExit,
    }),
    [
      addCustomTrack,
      muteMusic,
      playKeyClick,
      playMatchChime,
      shutdownForExit,
      removeCustomTrack,
      selectTrack,
      setHapticsEnabled,
      setSfxVolume,
      setVolume,
      unlockAndPlay,
      unmuteMusic,
    ],
  );

  return (
    <MusicActionsContext.Provider value={actions}>
      <MusicContext.Provider value={state}>{children}</MusicContext.Provider>
    </MusicActionsContext.Provider>
  );
}

export function useMusicActions() {
  const ctx = useContext(MusicActionsContext);
  if (!ctx) {
    throw new Error('useMusicActions must be used inside MusicProvider');
  }
  return ctx;
}

export function useMusic(): MusicContextValue {
  const state = useContext(MusicContext);
  const actions = useMusicActions();
  if (!state) {
    throw new Error('useMusic must be used inside MusicProvider');
  }
  return { ...state, ...actions };
}
