import { useWindowDimensions } from 'react-native';

/** True when the window is wider than tall (phone landscape, wide web, tablet). */
export function useLandscape() {
  const { width, height } = useWindowDimensions();
  return width > height;
}
