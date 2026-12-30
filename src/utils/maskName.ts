export const MASKED_STAR_GAP = 1;

/** How many stars stand in for a hidden partner name. Edge spaces do not count. */
export function maskedNameLength(name: string): number {
  const letters = name.trim().replace(/\s+/g, '');
  return Math.min(letters.length, 12);
}

/** How many whole stars fit in a row of the given width. */
export function starsThatFit(width: number, size: number, gap = MASKED_STAR_GAP): number {
  if (width <= 0 || size <= 0) {
    return 0;
  }
  return Math.max(0, Math.floor((width + gap) / (size + gap)));
}

/** Replace a partner name with stars so nearby people cannot read it. */
export function maskName(name: string): string {
  return '★'.repeat(maskedNameLength(name));
}

export function displayPartnerName(name: string, hidden: boolean): string {
  const trimmed = name.trim();
  return hidden ? maskName(trimmed) : trimmed;
}
