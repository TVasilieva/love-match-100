/**
 * Seven-day login streak rewards (no ad monetization).
 *
 * Economy anchors: hint = 1 coin in play, full auto = 8 coins, shop 10 hints = 8 coins,
 * shop 3 autos = 10 coins. Starter wallet = 40 coins.
 *
 * Weekly totals: 14 coins + 4 hints + 2 autos (~26–30 coin equivalent).
 * Loyal users get roughly one small pack worth of value per week while IAP stays meaningful.
 */
export type DailyRewardGrant = {
  day: number;
  coins: number;
  hints: number;
  autos: number;
};

export const DAILY_STREAK_DAYS = 7;

/** Minimum wall time between claims (blocks rapid clock-forward farming). */
export const DAILY_MIN_CLAIM_INTERVAL_MS = 20 * 60 * 60 * 1000;

/** Gap longer than this resets streak to day 1 on the next valid claim. */
export const DAILY_STREAK_BREAK_MS = 48 * 60 * 60 * 1000;

/** Device clock rolled back more than this → claim blocked until time catches up. */
export const DAILY_CLOCK_ROLLBACK_TOLERANCE_MS = 5 * 60 * 1000;

export const DAILY_REWARDS: DailyRewardGrant[] = [
  { day: 1, coins: 3, hints: 0, autos: 0 },
  { day: 2, coins: 0, hints: 2, autos: 0 },
  { day: 3, coins: 4, hints: 0, autos: 0 },
  { day: 4, coins: 0, hints: 0, autos: 1 },
  { day: 5, coins: 4, hints: 0, autos: 0 },
  { day: 6, coins: 0, hints: 2, autos: 0 },
  { day: 7, coins: 5, hints: 0, autos: 1 },
];

export function rewardForStreakDay(streakDay: number): DailyRewardGrant {
  const day = Math.min(DAILY_STREAK_DAYS, Math.max(1, Math.floor(streakDay)));
  return DAILY_REWARDS[day - 1]!;
}