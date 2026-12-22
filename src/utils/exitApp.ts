import { BackHandler, Platform } from 'react-native';
import LoveMatchExit from '../../modules/love-match-exit';

/** Close the Android task instead of only sending the app to the background. */
export function exitAppCompletely() {
  if (Platform.OS === 'android' && LoveMatchExit?.exit) {
    LoveMatchExit.exit();
    return;
  }
  if (Platform.OS === 'android') {
    BackHandler.exitApp();
  }
}

export async function leaveAppCompletely(shutdownAudio?: () => Promise<void>) {
  try {
    await shutdownAudio?.();
  } catch {
    /* still leave */
  }
  exitAppCompletely();
}
