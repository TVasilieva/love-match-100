import { describe, expect, it } from 'vitest';
import {
  DAILY_CLOCK_ROLLBACK_TOLERANCE_MS,
  DAILY_MIN_CLAIM_INTERVAL_MS,
  DAILY_STREAK_BREAK_MS,
} from '../monetization/dailyRewards';
import {
  applyDailyClaim,
  evaluateDailyStreak,
  localDayKey,
  touchDeviceClock,
  type DailyStreakRecord,
} from './dailyStreak';

function record(partial: Partial<DailyStreakRecord> = {}): DailyStreakRecord {
  return {
    streakDay: 1,
    lastClaimWallMs: 0,
    lastSeenWallMs: 0,
    lastClaimDayKey: '',
    ...partial,
  };
}

describe('daily streak anti-abuse', () => {
  const t0 = new Date('2026-06-01T12:00:00').getTime();

  it('allows first claim', () => {
    const view = evaluateDailyStreak(record(), t0);
    expect(view.canClaim).toBe(true);
    expect(view.pendingReward.day).toBe(1);
  });

  it('blocks second claim same calendar day', () => {
    const claimed = applyDailyClaim(record(), t0)!;
    const view = evaluateDailyStreak(claimed.record, t0 + 60_000);
    expect(view.block).toBe('already_today');
    expect(view.canClaim).toBe(false);
  });

  it('blocks forward date spam within min interval', () => {
    const evening = new Date('2026-06-01T23:00:00').getTime();
    const claimed = applyDailyClaim(record(), evening)!;
    const morning = new Date('2026-06-02T10:00:00').getTime();
    expect(localDayKey(morning)).not.toBe(localDayKey(evening));
    const view = evaluateDailyStreak(claimed.record, morning);
    expect(view.block).toBe('too_soon');
  });

  it('allows claim after min interval on a new day', () => {
    const claimed = applyDailyClaim(record(), t0)!;
    const next = t0 + DAILY_MIN_CLAIM_INTERVAL_MS + 60_000;
    const view = evaluateDailyStreak(claimed.record, next);
    expect(view.canClaim).toBe(true);
    expect(view.pendingReward.day).toBe(2);
  });

  it('advances streak only one day per claim', () => {
    const first = applyDailyClaim(record(), t0)!;
    const secondAt = t0 + DAILY_MIN_CLAIM_INTERVAL_MS + 1000;
    const second = applyDailyClaim(first.record, secondAt)!;
    expect(second.reward.day).toBe(2);
    expect(second.record.streakDay).toBe(3);
  });

  it('resets streak after long absence', () => {
    const claimed = applyDailyClaim({ ...record(), streakDay: 5 }, t0)!;
    const later = t0 + DAILY_STREAK_BREAK_MS + 1000;
    const view = evaluateDailyStreak(claimed.record, later);
    expect(view.streakWillReset).toBe(true);
    expect(view.pendingReward.day).toBe(1);
  });

  it('blocks clock rollback', () => {
    const seen = touchDeviceClock(record(), t0);
    const saved = { ...seen, lastSeenWallMs: t0 };
    const rolledBack = t0 - DAILY_CLOCK_ROLLBACK_TOLERANCE_MS - 1000;
    const view = evaluateDailyStreak(saved, rolledBack);
    expect(view.block).toBe('clock_rollback');
  });

  it('wraps from day 7 to day 1', () => {
    const seventh = applyDailyClaim(record({ streakDay: 7 }), t0)!;
    expect(seventh.reward.day).toBe(7);
    expect(seventh.record.streakDay).toBe(1);
  });
});