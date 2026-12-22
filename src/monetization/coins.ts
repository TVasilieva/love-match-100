export const START_COINS = 40;
export const FREE_HINTS_PER_READING = 3;
export const COST_HINT = 1;
export const COST_ALL = 8;

export type CoinSpendOffer = {
  id: string;
  labelKey: string;
  cost: number;
  hints: number;
  autos: number;
};

/** Spend in-app coins on hint / auto bundles (not Play IAP). */
export const COIN_SPEND_OFFERS: CoinSpendOffer[] = [
  { id: 'offer_hints_10', labelKey: 'coins.offerHints10', cost: 8, hints: 10, autos: 0 },
  { id: 'offer_hints_20', labelKey: 'coins.offerHints20', cost: 14, hints: 20, autos: 0 },
  { id: 'offer_autos_3', labelKey: 'coins.offerAutos3', cost: 10, hints: 0, autos: 3 },
  { id: 'offer_combo', labelKey: 'coins.offerCombo', cost: 20, hints: 15, autos: 2 },
];

export type CoinPackTier = 'coin' | 'pile' | 'sack';
export type CoinPackHighlight = 'popular' | 'best';

export const COIN_PACKS = [
  {
    id: 'coins_40',
    coins: 40,
    baseCoins: 40,
    bonusCoins: 0,
    price: '$0.99',
    tier: 'coin' as const,
  },
  {
    id: 'coins_100',
    coins: 100,
    baseCoins: 80,
    bonusCoins: 20,
    price: '$1.99',
    tier: 'pile' as const,
    highlight: 'popular' as const,
  },
  {
    id: 'coins_300',
    coins: 300,
    baseCoins: 200,
    bonusCoins: 100,
    price: '$4.99',
    tier: 'sack' as const,
    highlight: 'best' as const,
  },
] as const;

/** Force unlimited for every install of this build. Prefer the Profile switch instead. */
export function unlimitedFromEnv(): boolean {
  return process.env.EXPO_PUBLIC_UNLIMITED_COINS === '1';
}

/**
 * Preview / internal builds: friends can flip unlimited in Profile.
 * Store (production) builds must leave this unset so the switch never appears.
 */
export function testerToolsEnabled(): boolean {
  return __DEV__ || process.env.EXPO_PUBLIC_TESTER_TOOLS === '1';
}

/** Show empty partners/history on Home (layout check). Set EXPO_PUBLIC_PREVIEW_EMPTY_HOME=1 */
export function previewEmptyHomeSections(): boolean {
  return process.env.EXPO_PUBLIC_PREVIEW_EMPTY_HOME === '1';
}
