import { useFonts } from 'expo-font';

/** Serif italic for in-game muse lines (Latin/Cyrillic). */
export const fontFamilies = {
  muse: 'LoveMatchMuse',
} as const;

const museFontAsset = require('../../assets/fonts/CormorantGaramond_500Medium_Italic.ttf');

export function useAppFonts(): boolean {
  const [loaded] = useFonts({
    [fontFamilies.muse]: museFontAsset,
  });
  return loaded;
}

/** Cormorant has no CJK glyphs; keep system italic there. */
export function museUsesRomanceFont(language: string) {
  const base = language.split('-')[0]?.toLowerCase() ?? language;
  return base !== 'ja' && base !== 'ko' && base !== 'zh';
}