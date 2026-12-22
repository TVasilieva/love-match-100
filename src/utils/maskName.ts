/** How many stars stand in for a hidden partner name. Edge spaces do not count. */
export function maskedNameLength(name: string): number {
  const letters = name.trim().replace(/\s+/g, '');
  return Math.min(letters.length, 12);
}

/** Replace a partner name with stars so nearby people cannot read it. */
export function maskName(name: string): string {
  return '★'.repeat(maskedNameLength(name));
}

export function displayPartnerName(name: string, hidden: boolean): string {
  const trimmed = name.trim();
  return hidden ? maskName(trimmed) : trimmed;
}
