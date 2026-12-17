import {
  getStateFromPath as getStateFromPathDefault,
  LinkingOptions,
} from '@react-navigation/native';
import Constants from 'expo-constants';
import * as Linking from 'expo-linking';
import { Platform } from 'react-native';
import { RootParamList } from './types';

function readSchemes(value: string | string[] | undefined): string[] {
  if (typeof value === 'string') {
    return [value];
  }
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === 'string');
  }
  return [];
}

/** Prefixes for NavigationContainer — must not throw in release builds. */
function getLinkPrefixes(): string[] {
  const config = Constants.expoConfig;
  const platformConfig =
    Platform.OS === 'ios' ? config?.ios : config?.android;

  const schemes = [
    ...readSchemes(config?.scheme),
    ...readSchemes(platformConfig?.scheme),
  ];

  const nativeAppId =
    Platform.OS === 'ios'
      ? config?.ios?.bundleIdentifier
      : config?.android?.package;

  const unique = [
    ...new Set([...schemes, nativeAppId].filter(Boolean)),
  ] as string[];

  if (unique.length > 0) {
    return unique.map((scheme) => `${scheme}://`);
  }

  if (__DEV__) {
    try {
      return [Linking.createURL('/')];
    } catch {
      return [];
    }
  }

  return [];
}

const numberParam = {
  parse: Number,
  stringify: (value: number) => String(value),
};

const authScreens: NonNullable<LinkingOptions<RootParamList>['config']> = {
  initialRouteName: 'Welcome',
  screens: {
    Welcome: '',
    NotFound: 'not-found',
  },
};

const appScreens: NonNullable<LinkingOptions<RootParamList>['config']> = {
  initialRouteName: 'Home',
  screens: {
    Home: '',
    Profile: 'profile',
    PersonEditor: 'partners/:personId?',
    FortuneSetup: 'fortune/:personId?',
    Game: {
      path: 'play',
      parse: { age: numberParam.parse },
      stringify: { age: numberParam.stringify },
    },
    Result: {
      path: 'result',
      parse: {
        age: numberParam.parse,
        remainingCount: numberParam.parse,
      },
      stringify: {
        age: numberParam.stringify,
        remainingCount: numberParam.stringify,
      },
    },
    // Dev-only UI catalog — omit from production deep links.
    ...(__DEV__ ? { Gallery: 'gallery' } : {}),
    MusicSettings: 'music',
    PrivacyPolicy: 'privacy',
    HowToPlay: 'how-to',
    NotFound: 'not-found',
  },
};

/** Browser / deep-link map. Welcome and app stacks share prefixes but swap configs. */
export function createLinking(entered: boolean): LinkingOptions<RootParamList> {
  const config = entered ? appScreens : authScreens;
  const root = entered ? 'Home' : 'Welcome';

  return {
    prefixes: getLinkPrefixes(),
    config,
    getStateFromPath(path, options) {
      const state = getStateFromPathDefault(path, options);
      if (state) {
        return state;
      }
      return {
        index: 1,
        routes: [{ name: root }, { name: 'NotFound' }],
      };
    },
  };
}
