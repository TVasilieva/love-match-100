/** Replace a partner name with stars so nearby people cannot read it. */
export function maskName(name: string): string {
  const letters = name.replace(/\s+/g, '').trim();
  const len = Math.min(Math.max(letters.length || 4, 4), 12);
  return '★'.repeat(len);
}

export function displayPartnerName(name: string, hidden: boolean): string {
  return hidden ? maskName(name) : name;
}
