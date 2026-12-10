import { SavedPerson } from '../storage/types';

export type AuthStackParamList = {
  Welcome: undefined;
  SignIn: undefined;
  SignUp: undefined;
};

export type AppStackParamList = {
  Home: undefined;
  Profile: undefined;
  PersonEditor: { person?: SavedPerson };
  FortuneSetup: { person?: SavedPerson };
  Game: { name: string; age: number; birthDate: string; resume?: boolean };
  Result: { name: string; age: number; remainingCount: number; fortuneDate: string };
  Gallery: undefined;
  MusicSettings: undefined;
  PrivacyPolicy: undefined;
  HowToPlay: undefined;
};
