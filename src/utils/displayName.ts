/** Legacy guest placeholders that should trigger the name prompt once. */
const PLACEHOLDER_NAMES = new Set([
  'гость',
  'guest',
  'invitado',
  'ゲスト',
  '손님',
  '访客',
  'гість',
]);

/** True when the signed-in user still needs to pick a display name. */
export function needsDisplayName(name: string | undefined | null): boolean {
  const trimmed = (name ?? '').trim();
  if (!trimmed) {
    return true;
  }
  return PLACEHOLDER_NAMES.has(trimmed.toLowerCase());
}
