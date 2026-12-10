const NAME_MAX = 40;
const PASSWORD_MIN = 6;
const PASSWORD_MAX = 72;
const EMAIL_MAX = 254;
export const AGE_MIN = 10;
export const AGE_MAX = 100;
const DATE_HORIZON_YEARS = 50;
const AUDIO_TITLE_MAX = 80;
const AUDIO_MAX_BYTES = 20 * 1024 * 1024;
export const CUSTOM_TRACK_LIMIT = 20;

const NAME_PATTERN = /^[A-Za-zА-Яа-яЁёІіЇїЄєҐґ'’\s-]+$/;
const HAS_LETTER = /[A-Za-zА-Яа-яЁёІіЇїЄєҐґ]/;
const AGE_DIGITS = /^\d{1,3}$/;

export function isFortuneAge(age: number): boolean {
  return Number.isInteger(age) && age >= AGE_MIN && age <= AGE_MAX;
}
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const AUDIO_EXT = /\.(mp3|m4a|wav|aac|ogg)(?:\?.*)?$/i;
const AUDIO_MIME = /^(audio\/(mpeg|mp4|x-m4a|wav|x-wav|aac|ogg|mp3)|application\/ogg)(\s*;.*)?$/i;
const LOCAL_URI_PREFIX = /^(file:|content:|ph:\/\/|blob:|asset:|data:audio\/)/i;

export function normalizeName(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

function nameError(normalized: string): string | undefined {
  if (normalized.length < 2 || !HAS_LETTER.test(normalized) || !NAME_PATTERN.test(normalized)) {
    return 'validation.name';
  }
  if (normalized.includes('--')) {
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

export function validateDisplayName(name: string) {
  const normalized = normalizeName(name);
  const error = nameError(normalized);
  return {
    errors: error ? ({ name: error } as Record<string, string>) : ({} as Record<string, string>),
    name: normalized,
  };
}

export function validateAuth(input: {
  name?: string;
  email: string;
  password: string;
  needName?: boolean;
}) {
  const errors: Record<string, string> = {};
  if (input.needName) {
    const nameResult = validateDisplayName(input.name ?? '');
    if (nameResult.errors.name) {
      errors.name = nameResult.errors.name;
    }
  }
  const email = input.email.trim().toLowerCase();
  if (!email || email.length > EMAIL_MAX || !EMAIL_PATTERN.test(email)) {
    errors.email = 'validation.email';
  }
  if (input.password.trim().length === 0) {
    errors.password = 'validation.passwordBlank';
  } else if (input.password.length < PASSWORD_MIN || input.password.length > PASSWORD_MAX) {
    errors.password = 'validation.password';
  }
  return errors;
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

/** Name + age + fortune date for a single reading (date is not partner profile data). */
export function validatePerson(input: { name: string; age: string; birthDate: string }) {
  const base = validatePartner({ name: input.name, age: input.age });
  const errors = { ...base.errors };
  const date = parseBirthDate(input.birthDate);
  if (!date) {
    errors.birthDate = 'validation.dateFormat';
  } else if (date <= startOfToday()) {
    errors.birthDate = 'validation.dateFuture';
  } else if (date > maxFortuneDate()) {
    errors.birthDate = 'validation.dateFar';
  }
  return { errors, age: base.age, name: base.name, date };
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
