/** Hearts and match chimes. Autofill turns this off so the board stays quiet. */
let enabled = true;

export function setMatchFxEnabled(value: boolean) {
  enabled = value;
}

export function matchFxEnabled() {
  return enabled;
}
