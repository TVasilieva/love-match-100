import { isFortuneAge } from '../utils/validation';
import { AppStackParamList } from './types';

export function readGameParams(params?: AppStackParamList['Game']) {
  const name = params?.name?.trim() ?? '';
  const age = typeof params?.age === 'number' ? params.age : Number.NaN;
  const birthDate = params?.birthDate ?? '';
  const completedFortunes =
    typeof params?.completedFortunes === 'number' && params.completedFortunes >= 0
      ? Math.floor(params.completedFortunes)
      : 0;
  return {
    name,
    age,
    birthDate,
    completedFortunes,
    valid: Boolean(name && birthDate && isFortuneAge(age)),
  };
}

export function readResultParams(params?: AppStackParamList['Result']) {
  const name = params?.name?.trim() ?? '';
  const age = typeof params?.age === 'number' ? params.age : Number.NaN;
  const remainingCount =
    typeof params?.remainingCount === 'number' ? params.remainingCount : Number.NaN;
  const fortuneDate = params?.fortuneDate ?? '';
  return {
    name,
    age,
    remainingCount,
    fortuneDate,
    readingId: params?.readingId,
    valid: Boolean(
      name && fortuneDate && Number.isFinite(age) && Number.isFinite(remainingCount),
    ),
  };
}
