#!/usr/bin/env bash
# Copy dist-aab/*.aab to Windows Downloads (Play upload from Explorer).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WIN_DOWNLOADS="/mnt/c/Users/tonya/Downloads"

if [[ ! -d "$WIN_DOWNLOADS" ]]; then
  echo "Windows Downloads not found: $WIN_DOWNLOADS" >&2
  exit 1
fi

if [[ $# -ge 1 ]]; then
  SRC="$1"
else
  SRC="$(ls -t "$ROOT"/dist-aab/love-match-100-*.aab 2>/dev/null | head -1)"
fi

if [[ -z "${SRC:-}" || ! -f "$SRC" ]]; then
  echo "No AAB to copy. Pass path or build first into dist-aab/." >&2
  exit 1
fi

BASENAME="$(basename "$SRC")"
DEST="$WIN_DOWNLOADS/$BASENAME"
cp -f "$SRC" "$DEST"
ls -la "$DEST"
echo "OK: $DEST"