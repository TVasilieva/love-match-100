import AsyncStorage from '@react-native-async-storage/async-storage';
import { START_COINS } from '../monetization/coins';

const KEY = 'lm100.wallet.v1';

export type WalletRecord = {
  coins: number;
  /** Remembered switch. Store builds ignore it; preview/dev honor it. */
  devUnlimited: boolean;
  bonusHints?: number;
  bonusAutos?: number;
  /** One-time floor so build 1.0.0 (6) testers are not stuck on the old 10-coin start. */
  build6Grant?: boolean;
};

function fallback(): WalletRecord {
  return { coins: START_COINS, devUnlimited: __DEV__ };
}

export async function loadWallet(): Promise<WalletRecord> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) {
    const initial = fallback();
    await AsyncStorage.setItem(KEY, JSON.stringify(initial));
    return initial;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<WalletRecord>;
    const parsedCoins = Number(parsed.coins);
    let coins = Number.isFinite(parsedCoins) && parsedCoins >= 0 ? Math.floor(parsedCoins) : START_COINS;
    const devUnlimited = Boolean(parsed.devUnlimited);
    if (!parsed.build6Grant) {
      coins = Math.max(coins, START_COINS);
      const next: WalletRecord = { coins, devUnlimited, build6Grant: true };
      await AsyncStorage.setItem(KEY, JSON.stringify(next));
      return next;
    }
    const bonusHints = Number.isFinite(Number(parsed.bonusHints))
      ? Math.max(0, Math.floor(Number(parsed.bonusHints)))
      : 0;
    const bonusAutos = Number.isFinite(Number(parsed.bonusAutos))
      ? Math.max(0, Math.floor(Number(parsed.bonusAutos)))
      : 0;
    return { coins, devUnlimited, build6Grant: true, bonusHints, bonusAutos };
  } catch {
    return fallback();
  }
}

export async function saveWallet(record: WalletRecord): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(record));
}
