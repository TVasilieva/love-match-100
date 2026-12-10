import {
  getStateFromPath as getStateFromPathDefault,
  LinkingOptions,
} from '@react-navigation/native';
import * as Linking from 'expo-linking';
import { RootParamList } from './types';

const prefixes = [Linking.createURL('/')];

const numberParam = {
  parse: Number,
  stringify: (value: number) => String(value),
};

const authScreens: NonNullable<LinkingOptions<RootParamList>['config']> = {
  initialRouteName: 'Welcome',
  screens: {
    Welcome: '',
    SignIn: 'sign-in',
    SignUp: 'sign-up',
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

/** Browser / deep-link map. Auth and app stacks share prefixes but swap configs. */
export function createLinking(signedIn: boolean): LinkingOptions<RootParamList> {
  const config = signedIn ? appScreens : authScreens;
  const root = signedIn ? 'Home' : 'Welcome';

  return {
    prefixes,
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
