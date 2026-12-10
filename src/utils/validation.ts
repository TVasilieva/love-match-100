export function parseBirthDate(value: string): Date | null {
  const match = value.trim().match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (!match) {
    return null;
  }
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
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

export function validateAuth(input: {
  name?: string;
  email: string;
  password: string;
  needName?: boolean;
}) {
  const errors: Record<string, string> = {};
  if (input.needName && (!input.name || input.name.trim().length < 2)) {
    errors.name = 'validation.name';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) {
    errors.email = 'validation.email';
  }
  if (input.password.length < 6) {
    errors.password = 'validation.password';
  }
  return errors;
}

function startOfToday() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
}

export function validatePartner(input: { name: string; age: string }) {
  const errors: Record<string, string> = {};
  if (!/^[A-Za-zА-Яа-яЁёІіЇїЄєҐґ\s-]+$/.test(input.name.trim()) || input.name.trim().length < 2) {
    errors.name = 'validation.name';
  }
  const age = Number(input.age);
  if (!Number.isInteger(age) || age < 6 || age > 110) {
    errors.age = 'validation.age';
  }
  return { errors, age };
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
  }
  return { errors, age: base.age, date };
}
