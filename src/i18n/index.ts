import * as Localization from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PLAYABLE_MAX_COLUMNS } from '../engine/digits';
import en from './locales/en.json';
import es from './locales/es.json';
import ja from './locales/ja.json';
import ko from './locales/ko.json';
import ru from './locales/ru.json';
import uk from './locales/uk.json';
import zh from './locales/zh.json';

const LANG_KEY = 'lm100.locale';

export const supportedLngs = ['ru', 'uk', 'en', 'zh', 'ja', 'ko', 'es'] as const;
export type AppLanguage = (typeof supportedLngs)[number];

const resources = {
  ru: { translation: ru },
  uk: { translation: uk },
  en: { translation: en },
  zh: { translation: zh },
  ja: { translation: ja },
  ko: { translation: ko },
  es: { translation: es },
};

function deviceLanguage(): AppLanguage {
  const code = Localization.getLocales()[0]?.languageCode ?? 'ru';
  if (supportedLngs.includes(code as AppLanguage)) {
    return code as AppLanguage;
  }
  if (code === 'zh-Hans' || code === 'zh-Hant') {
    return 'zh';
  }
  return 'ru';
}

const i18nReady = i18n.use(initReactI18next).init({
  resources,
  lng: deviceLanguage(),
  fallbackLng: 'ru',
  interpolation: {
    escapeValue: false,
    defaultVariables: {
      playableMaxColumns: PLAYABLE_MAX_COLUMNS,
    },
  },
});

export async function initI18n() {
  await i18nReady;
  const saved = await AsyncStorage.getItem(LANG_KEY);
  const lng =
    saved && supportedLngs.includes(saved as AppLanguage)
      ? (saved as AppLanguage)
      : deviceLanguage();
  if (i18n.language !== lng) {
    await i18n.changeLanguage(lng);
  }
}

export async function setAppLanguage(lng: AppLanguage) {
  await AsyncStorage.setItem(LANG_KEY, lng);
  await i18n.changeLanguage(lng);
}

export default i18n;
