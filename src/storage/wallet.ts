import AsyncStorage from '@react-native-async-storage/async-storage';
import { START_COINS } from '../monetization/coins';

const KEY = 'lm100.wallet.v1';

export type WalletRecord = {
  coins: number;
  /** Remembered switch. Store builds ignore it; preview/dev honor it. */
  devUnlimited: boolean;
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
    const coins = Number(parsed.coins);
    return {
      coins: Number.isFinite(coins) && coins >= 0 ? Math.floor(coins) : START_COINS,
      devUnlimited: Boolean(parsed.devUnlimited),
    };
  } catch {
    return fallback();
  }
}

export async function saveWallet(record: WalletRecord): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(record));
}
