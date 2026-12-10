import { AudioSource } from 'expo-audio';

export type BuiltInTrackId = 'soft-piano' | 'night-calm';

export type MusicTrackDef = {
  id: BuiltInTrackId;
  titleKey: string;
  source: AudioSource;
};

/** Soft background loops for long readings. See assets/audio/ATTRIBUTION.md */
export const BUILT_IN_TRACKS: MusicTrackDef[] = [
  {
    id: 'soft-piano',
    titleKey: 'music.builtIn1',
    source: require('../../assets/audio/calm-soft-piano.mp3'),
  },
  {
    id: 'night-calm',
    titleKey: 'music.builtIn2',
    source: require('../../assets/audio/calm-night.mp3'),
  },
];

export const DEFAULT_TRACK_ID: BuiltInTrackId = 'soft-piano';
/** Quiet enough to sit under tapping for a long reading */
export const DEFAULT_VOLUME = 0.34;

export function isKnownTrackId(
  trackId: string,
  customIds: string[] = [],
): boolean {
  return (
    BUILT_IN_TRACKS.some((track) => track.id === trackId) ||
    customIds.includes(trackId)
  );
}
