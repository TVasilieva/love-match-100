/** Age unit for labels like «33 года». Falls back to the static locale word. */
export function ageYearsWord(age: number, language: string, fallback: string): string {
  const lang = language.split('-')[0];
  const n = Math.abs(Math.trunc(age));
  const mod100 = n % 100;
  const mod10 = n % 10;

  if (lang === 'ru') {
    if (mod100 >= 11 && mod100 <= 14) {
      return 'лет';
    }
    if (mod10 === 1) {
      return 'год';
    }
    if (mod10 >= 2 && mod10 <= 4) {
      return 'года';
    }
    return 'лет';
  }

  if (lang === 'uk') {
    if (mod100 >= 11 && mod100 <= 14) {
      return 'років';
    }
    if (mod10 === 1) {
      return 'рік';
    }
    if (mod10 >= 2 && mod10 <= 4) {
      return 'роки';
    }
    return 'років';
  }

  if (lang === 'en') {
    return n === 1 ? 'year' : 'years';
  }

  return fallback;
}
