export type AuthStackParamList = {
  Welcome: undefined;
  SignIn: undefined;
  SignUp: undefined;
  NotFound: undefined;
};

export type AppStackParamList = {
  Home: undefined;
  Profile: undefined;
  /** Deep link: `/partners` or `/partners/:personId`. */
  PersonEditor: { personId?: string } | undefined;
  /** Deep link: `/fortune` or `/fortune/:personId`. */
  FortuneSetup: { personId?: string } | undefined;
  Game: { name: string; age: number; birthDate: string };
  Result: {
    name: string;
    age: number;
    remainingCount: number;
    fortuneDate: string;
    /** Stable id so a refresh does not write the reading into history again. */
    readingId?: string;
  };
  Gallery: undefined;
  MusicSettings: undefined;
  PrivacyPolicy: undefined;
  HowToPlay: undefined;
  NotFound: undefined;
};

/** Flat union used by NavigationContainer linking (only one stack is mounted). */
export type RootParamList = AuthStackParamList & AppStackParamList;
