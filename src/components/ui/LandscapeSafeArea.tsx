import React, { ReactNode, useMemo } from 'react';
import { Platform, StatusBar, useWindowDimensions } from 'react-native';
import {
  SafeAreaInsetsContext,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

/** Landscape phones often report top inset 0, so headers sit on the bezel. */
function minLandscapeTopInset() {
  if (Platform.OS === 'android') {
    return Math.max(StatusBar.currentHeight ?? 0, 20);
  }
  return 16;
}

export function LandscapeSafeArea({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const landscape = width > height;
  const top = landscape ? Math.max(insets.top, minLandscapeTopInset()) : insets.top;
  const value = useMemo(
    () => (top === insets.top ? insets : { ...insets, top }),
    [insets, top],
  );

  return (
    <SafeAreaInsetsContext.Provider value={value}>{children}</SafeAreaInsetsContext.Provider>
  );
}
