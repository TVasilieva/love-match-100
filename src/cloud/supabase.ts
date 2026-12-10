/**
 * Optional cloud sync (not required for MVP).
 * Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in `.env` when ready.
 */
export const supabaseConfig = {
  url: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  anonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '',
};

export function isCloudConfigured(): boolean {
  return Boolean(supabaseConfig.url && supabaseConfig.anonKey);
}

/** Placeholder — wire @supabase/supabase-js when enabling cloud. */
export async function syncPushPlaceholder(): Promise<void> {
  if (!isCloudConfigured()) {
    return;
  }
}
