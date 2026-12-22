import * as Localization from 'expo-localization';
import { parseBirthDate } from './validation';

type DateOrder = 'dmy' | 'mdy' | 'ymd';

function deviceLocale() {
  return Localization.getLocales()[0];
}

/** Calendar order from the phone locale, not from Hermes `toLocaleString` (often stuck on en-US). */
export function deviceDateOrder(): DateOrder {
  const locale = deviceLocale();
  const lang = locale?.languageCode ?? 'ru';
  const region = locale?.regionCode ?? '';
  if (lang === 'zh' || lang === 'ja' || lang === 'ko' || lang === 'hu') {
    return 'ymd';
  }
  if (region === 'US' || region === 'PH') {
    return 'mdy';
  }
  return 'dmy';
}

function deviceUses24Hour(): boolean {
  const flag = Localization.getCalendars()[0]?.uses24hourClock;
  if (typeof flag === 'boolean') {
    return flag;
  }
  return deviceDateOrder() !== 'mdy';
}

function pad(value: number) {
  return String(value).padStart(2, '0');
}

export function formatDeviceDate(date: Date): string {
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const day = pad(date.getDate());
  const month = pad(date.getMonth() + 1);
  const year = String(date.getFullYear());
  const order = deviceDateOrder();
  if (order === 'mdy') {
    return `${month}/${day}/${year}`;
  }
  if (order === 'ymd') {
    return `${year}.${month}.${day}`;
  }
  return `${day}.${month}.${year}`;
}

export function formatDeviceDateTime(date: Date): string {
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const datePart = formatDeviceDate(date);
  const minutes = pad(date.getMinutes());
  if (!deviceUses24Hour()) {
    const raw = date.getHours();
    const suffix = raw >= 12 ? 'PM' : 'AM';
    const hours = raw % 12 || 12;
    return `${datePart}, ${hours}:${minutes} ${suffix}`;
  }
  return `${datePart}, ${pad(date.getHours())}:${minutes}`;
}

/** Fortune date as stored: DD.MM.YYYY text or an ISO timestamp from the setup screen. */
export function formatStoredDate(value: string): string {
  const manual = parseBirthDate(value);
  if (manual) {
    return formatDeviceDate(manual);
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return formatDeviceDate(date);
}

export function formatStoredDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return formatDeviceDateTime(date);
}
