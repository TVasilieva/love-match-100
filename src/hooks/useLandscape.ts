import { useWindowDimensions } from 'react-native';

/**
 * True when the window itself is wider than tall.
 * The phone rotation lock is the source of truth: the app does not force landscape,
 * so a portrait-locked device stays portrait here.
 */
export function useLandscape() {
  const { width, height } = useWindowDimensions();
  return width > height;
}
