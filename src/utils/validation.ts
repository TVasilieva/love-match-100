const NAME_MAX = 40;
export const AGE_MIN = 10;
export const AGE_MAX = 100;
const DATE_HORIZON_YEARS = 50;
const AUDIO_TITLE_MAX = 80;
const AUDIO_MAX_BYTES = 20 * 1024 * 1024;
export const CUSTOM_TRACK_LIMIT = 20;

/** Letters in any script, combining marks, apostrophe, spaces, hyphen. */
const NAME_PATTERN = /^[\p{L}\p{M}'’\s-]+$/u;
const HAS_LETTER = /\p{L}/u;
const HAS_DIGIT = /\p{N}/u;
const INVISIBLE_CHARS = /[\u200B-\u200D\u2060\uFEFF]/g;
const AGE_DIGITS = /^\d{1,3}$/;

export function isFortuneAge(age: number): boolean {
  return Number.isInteger(age) && age >= AGE_MIN && age <= AGE_MAX;
}
const AUDIO_EXT = /\.(mp3|m4a|wav|aac|ogg)(?:\?.*)?$/i;
const AUDIO_MIME = /^(audio\/(mpeg|mp4|x-m4a|wav|x-wav|aac|ogg|mp3)|application\/ogg)(\s*;.*)?$/i;
const LOCAL_URI_PREFIX = /^(file:|content:|ph:\/\/|blob:|asset:|data:audio\/)/i;

export function normalizeName(value: string): string {
  return value.replace(INVISIBLE_CHARS, '').trim().replace(/\s+/g, ' ');
}

export function validateDisplayName(name: string) {
  const normalized = normalizeName(name);
  const error = nameError(normalized);
  return {
    errors: error ? ({ name: error } as Record<string, string>) : ({} as Record<string, string>),
    name: normalized,
  };
}

function nameError(normalized: string): string | undefined {
  if (!normalized) {
    return 'validation.name';
  }
  if (HAS_DIGIT.test(normalized)) {
    return 'validation.nameDigits';
  }
  if (!NAME_PATTERN.test(normalized) || normalized.includes('--')) {
    return 'validation.nameSymbols';
  }
  if (!HAS_LETTER.test(normalized)) {
    return 'validation.name';
  }
  if (normalized.length > NAME_MAX) {
    return 'validation.nameMax';
  }
  return undefined;
}

export function parseBirthDate(value: string): Date | null {
  const trimmed = value.trim();
  // One separator type only — reject mixed 01.02-2030.
  const match = trimmed.match(/^(\d{1,2})([./-])(\d{1,2})\2(\d{4})$/);
  if (!match) {
    return null;
  }
  const day = Number(match[1]);
  const month = Number(match[3]);
  const year = Number(match[4]);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

export function formatBirthDate(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${day}.${month}.${date.getFullYear()}`;
}

function startOfToday() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
}

function maxFortuneDate() {
  const date = startOfToday();
  date.setFullYear(date.getFullYear() + DATE_HORIZON_YEARS);
  return date;
}

/** Valid pick range for fortune date (today … today + horizon). */
export function fortuneDateBounds(): { min: Date; max: Date } {
  return { min: startOfToday(), max: maxFortuneDate() };
}

export function validatePartner(input: { name: string; age: string }) {
  const errors: Record<string, string> = {};
  const name = normalizeName(input.name);
  const nameErr = nameError(name);
  if (nameErr) {
    errors.name = nameErr;
  }

  const ageRaw = input.age.trim();
  let age = Number.NaN;
  if (!AGE_DIGITS.test(ageRaw)) {
    errors.age = 'validation.age';
  } else {
    age = Number(ageRaw);
    if (!isFortuneAge(age)) {
      errors.age = 'validation.age';
    }
  }
  return { errors, age, name };
}

export function validateFortuneDate(value: string): { date: Date | null; error?: string } {
  const date = parseBirthDate(value);
  if (!date) {
    return { date: null, error: 'validation.dateFormat' };
  }
  if (date < startOfToday()) {
    return { date, error: 'validation.dateFuture' };
  }
  if (date > maxFortuneDate()) {
    return { date, error: 'validation.dateFar' };
  }
  return { date };
}

/** Name + age + fortune date for a single reading (date is not partner profile data). */
export function validatePerson(input: { name: string; age: string; birthDate: string }) {
  const base = validatePartner({ name: input.name, age: input.age });
  const errors = { ...base.errors };
  const dateCheck = validateFortuneDate(input.birthDate);
  if (dateCheck.error) {
    errors.birthDate = dateCheck.error;
  }
  return { errors, age: base.age, name: base.name, date: dateCheck.date };
}

export function isRemoteAudioUri(uri: string): boolean {
  return /^https?:\/\//i.test(uri.trim());
}

function audioLooksSupported(uri: string, mimeType?: string, fileName?: string): boolean {
  if (mimeType && AUDIO_MIME.test(mimeType.trim())) {
    return true;
  }
  const probe = `${fileName ?? ''} ${uri}`.trim();
  return AUDIO_EXT.test(probe);
}

function isLocalAudioUri(uri: string): boolean {
  const trimmed = uri.trim();
  if (!trimmed || isRemoteAudioUri(trimmed)) {
    return false;
  }
  if (LOCAL_URI_PREFIX.test(trimmed)) {
    return true;
  }
  // Absolute/relative paths without a remote scheme.
  return !/^[a-z][a-z0-9+.-]*:/i.test(trimmed);
}

export function validateCustomAudio(input: {
  uri: string;
  title?: string;
  size?: number | null;
  mimeType?: string | null;
  name?: string | null;
  currentCount?: number;
}) {
  const errors: Record<string, string> = {};
  const uri = input.uri.trim();
  if (!uri) {
    errors.audio = 'validation.audioType';
    return { errors, title: '', uri };
  }
  if (isRemoteAudioUri(uri)) {
    errors.audio = 'validation.audioRemote';
    return { errors, title: '', uri };
  }
  if (!isLocalAudioUri(uri) || !audioLooksSupported(uri, input.mimeType ?? undefined, input.name ?? undefined)) {
    errors.audio = 'validation.audioType';
  }
  if (typeof input.size === 'number' && Number.isFinite(input.size) && input.size > AUDIO_MAX_BYTES) {
    errors.audio = 'validation.audioSize';
  }
  if (
    typeof input.currentCount === 'number' &&
    input.currentCount >= CUSTOM_TRACK_LIMIT
  ) {
    errors.audio = 'validation.audioLimit';
  }
  const title = normalizeName(input.title ?? input.name ?? uri.split('/').pop() ?? 'Track').slice(
    0,
    AUDIO_TITLE_MAX,
  );
  if (!title) {
    errors.audio = 'validation.audioType';
  }
  return { errors, title, uri };
}
