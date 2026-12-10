import { AudioSource } from 'expo-audio';

export type BuiltInTrackId = 'calm-1' | 'calm-2';

export type MusicTrackDef = {
  id: BuiltInTrackId;
  titleKey: string;
  source: AudioSource;
};

/** Soft romantic loops (CC-BY). See assets/audio/ATTRIBUTION.md */
export const BUILT_IN_TRACKS: MusicTrackDef[] = [
  {
    id: 'calm-1',
    titleKey: 'music.builtIn1',
    source: require('../../assets/audio/romance-lullaby.mp3'),
  },
  {
    id: 'calm-2',
    titleKey: 'music.builtIn2',
    source: require('../../assets/audio/romance-piano.mp3'),
  },
];

export const DEFAULT_TRACK_ID: BuiltInTrackId = 'calm-1';
/** Quiet enough for fortune / puzzle atmosphere */
export const DEFAULT_VOLUME = 0.28;
