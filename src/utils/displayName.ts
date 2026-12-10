/** True when the app still needs the player's display name. */
export function needsDisplayName(name: string | undefined | null): boolean {
  return !(name ?? '').trim();
}
