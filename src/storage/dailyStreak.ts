import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  DAILY_CLOCK_ROLLBACK_TOLERANCE_MS,
  DAILY_MIN_CLAIM_INTERVAL_MS,
  DAILY_STREAK_BREAK_MS,
  DAILY_STREAK_DAYS,
  DailyRewardGrant,
  rewardForStreakDay,
} from '../monetization/dailyRewards';

const KEY = 'lm100.dailyStreak.v1';

export type DailyStreakRecord = {
  /** Next reward index 1–7. */
  streakDay: number;
  lastClaimWallMs: number;
  /** Highest device time seen (anti clock rollback). */
  lastSeenWallMs: number;
  /** Local calendar day of last successful claim (YYYY-MM-DD). */
  lastClaimDayKey: string;
};

export type DailyClaimBlock =
  | 'clock_rollback'
  | 'too_soon'
  | 'already_today'
  | null;

export type DailyStreakView = {
  record: DailyStreakRecord;
  canClaim: boolean;
  block: DailyClaimBlock;
  /** Reward for the current streak day if claim succeeds. */
  pendingReward: DailyRewardGrant;
  /** After claim, streak day becomes this (1 if cycle completed). */
  nextStreakDayAfterClaim: number;
  streakWillReset: boolean;
};

function fallbackRecord(): DailyStreakRecord {
  return {
    streakDay: 1,
    lastClaimWallMs: 0,
    lastSeenWallMs: 0,
    lastClaimDayKey: '',
  };
}

export function localDayKey(ms: number): string {
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function normalizeRecord(raw: Partial<DailyStreakRecord> | null | undefined): DailyStreakRecord {
  const base = fallbackRecord();
  if (!raw) {
    return base;
  }
  const streakDay = Number(raw.streakDay);
  const lastClaimWallMs = Number(raw.lastClaimWallMs);
  const lastSeenWallMs = Number(raw.lastSeenWallMs);
  return {
    streakDay:
      Number.isFinite(streakDay) && streakDay >= 1 && streakDay <= DAILY_STREAK_DAYS
        ? Math.floor(streakDay)
        : base.streakDay,
    lastClaimWallMs: Number.isFinite(lastClaimWallMs) && lastClaimWallMs >= 0 ? lastClaimWallMs : 0,
    lastSeenWallMs: Number.isFinite(lastSeenWallMs) && lastSeenWallMs >= 0 ? lastSeenWallMs : 0,
    lastClaimDayKey: typeof raw.lastClaimDayKey === 'string' ? raw.lastClaimDayKey : '',
  };
}

export function touchDeviceClock(record: DailyStreakRecord, nowMs: number): DailyStreakRecord {
  const seen = Math.max(record.lastSeenWallMs, nowMs);
  return seen === record.lastSeenWallMs ? record : { ...record, lastSeenWallMs: seen };
}

function streakBroken(record: DailyStreakRecord, nowMs: number): boolean {
  if (record.lastClaimWallMs <= 0) {
    return false;
  }
  return nowMs - record.lastClaimWallMs > DAILY_STREAK_BREAK_MS;
}

function effectiveStreakDay(record: DailyStreakRecord, nowMs: number): number {
  if (streakBroken(record, nowMs)) {
    return 1;
  }
  return record.streakDay;
}

export function evaluateDailyStreak(
  record: DailyStreakRecord,
  nowMs: number,
): DailyStreakView {
  const touched = touchDeviceClock(record, nowMs);
  const dayKey = localDayKey(nowMs);
  const pendingDay = effectiveStreakDay(touched, nowMs);
  const pendingReward = rewardForStreakDay(pendingDay);
  const willReset = streakBroken(touched, nowMs);

  let block: DailyClaimBlock = null;

  if (nowMs < touched.lastSeenWallMs - DAILY_CLOCK_ROLLBACK_TOLERANCE_MS) {
    block = 'clock_rollback';
  } else if (touched.lastClaimDayKey && dayKey === touched.lastClaimDayKey) {
    block = 'already_today';
  } else if (
    touched.lastClaimWallMs > 0 &&
    nowMs < touched.lastClaimWallMs + DAILY_MIN_CLAIM_INTERVAL_MS
  ) {
    block = 'too_soon';
  }

  const nextAfter =
    pendingDay >= DAILY_STREAK_DAYS ? 1 : pendingDay + 1;

  return {
    record: touched,
    canClaim: block === null,
    block,
    pendingReward,
    nextStreakDayAfterClaim: nextAfter,
    streakWillReset: willReset,
  };
}

export function applyDailyClaim(
  record: DailyStreakRecord,
  nowMs: number,
): { record: DailyStreakRecord; reward: DailyRewardGrant } | null {
  const view = evaluateDailyStreak(record, nowMs);
  if (!view.canClaim) {
    return null;
  }
  const reward = view.pendingReward;
  const next: DailyStreakRecord = {
    streakDay: view.nextStreakDayAfterClaim,
    lastClaimWallMs: nowMs,
    lastSeenWallMs: Math.max(view.record.lastSeenWallMs, nowMs),
    lastClaimDayKey: localDayKey(nowMs),
  };
  return { record: next, reward };
}

export async function loadDailyStreak(): Promise<DailyStreakRecord> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) {
    const initial = fallbackRecord();
    await AsyncStorage.setItem(KEY, JSON.stringify(initial));
    return initial;
  }
  try {
    return normalizeRecord(JSON.parse(raw) as Partial<DailyStreakRecord>);
  } catch {
    return fallbackRecord();
  }
}

export async function saveDailyStreak(record: DailyStreakRecord): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(record));
}