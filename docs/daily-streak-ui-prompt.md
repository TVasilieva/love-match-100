# Prompt: Daily streak UI/UX (Love Match 100)

Copy into a strong visual/UI model (or a dev agent with repo access).

---

Design a **7-day daily login reward** modal for **Love Match 100**, a React Native (Expo) app: romantic pink–lilac fortune game. No ads; rewards are coins, bonus hints, and bonus auto-fill runs.

## Product

- Streak: days 1–7 with fixed rewards, then cycle repeats.
- Miss >48h without claim → back to day 1.
- One claim per calendar day; min 20h between claims; clock rollback blocked.
- Entry: auto on Home when claim is ready; menu item "Daily gift" with short text label (no dot badge).

## Economy (do not change)

| Day | Reward |
|-----|--------|
| 1 | 3 coins |
| 2 | 2 hints |
| 3 | 4 coins |
| 4 | 1 auto |
| 5 | 4 coins |
| 6 | 2 hints |
| 7 | 5 coins + 1 auto |

## Visual language (match existing app)

- Colors from theme only: `primary` #E56B9A, `primaryDark`, `primarySoft`, `lilac`, `gold`, `surface`, `surfaceSoft`, `textMuted`.
- Typography: bold titles, soft subtitles.
- Reuse patterns from **CoinShopModal** and **PurchaseSuccess**: `LinearGradient` header, coin art, hint/auto icons, subtle sparkles on claim (optional).
- Interactions: **Button** / **Pressable** with press feedback; **no** new hex colors.

## Layout requirements

1. Full-screen dimmed overlay; card max width ~400px, rounded `radii.xl`.
2. Header: title + short subtitle explaining streak rules (no em dash U+2014 in copy).
3. **Horizontal strip** of 7 day cells: day number, tiny icon(s), reward label; states: done (check), today (accent ring), upcoming (muted).
4. Center: today's reward summary; secondary line for block reasons (wrong clock / already claimed / wait).
5. Primary CTA: "Collect"; after success, celebration + "Great" to dismiss.
6. Accessible: each day cell has `accessibilityLabel`; close button labeled.

## Deliverables

- React Native component(s) in `src/components/daily/` using `useDailyStreak()` from `src/context/DailyStreakContext.tsx`.
- i18n keys under `dailyStreak.*` in all 7 locale JSON files.
- No backend; persistence already in `src/storage/dailyStreak.ts`.

## Anti-cheat (UI copy only)

- If device time goes backward: explain to fix date/time (no accusatory tone).
- If user spams forward date: explain that changing clock does not skip the wait.

Implement minimally; avoid extra abstractions.