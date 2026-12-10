import { LinkingOptions } from '@react-navigation/native';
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
    Gallery: 'gallery',
    MusicSettings: 'music',
    PrivacyPolicy: 'privacy',
    HowToPlay: 'how-to',
  },
};

/** Browser / deep-link map. Auth and app stacks share prefixes but swap configs. */
export function createLinking(signedIn: boolean): LinkingOptions<RootParamList> {
  return {
    prefixes,
    config: signedIn ? appScreens : authScreens,
  };
}
