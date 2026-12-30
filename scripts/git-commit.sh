#!/usr/bin/env bash
# Commit without Co-authored-by trailers that the IDE may inject into plain `git commit`.
# Usage (from repo root): scripts/git-commit.sh -F path/to/message.txt
# Amend message only:       scripts/git-commit.sh --amend -F path/to/message.txt
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

AMEND=0
MSG_FILE=""
while [[ $# -gt 0 ]]; do
  case "$1" in
    --amend) AMEND=1; shift ;;
    -F) MSG_FILE="${2:?missing message file}"; shift 2 ;;
    *) echo "Unknown arg: $1" >&2; exit 1 ;;
  esac
done

if [[ -z "$MSG_FILE" || ! -f "$MSG_FILE" ]]; then
  echo "Provide -F path/to/commit-message.txt" >&2
  exit 1
fi

if grep -qi 'co-authored-by' "$MSG_FILE"; then
  echo "Refusing: message file must not contain Co-authored-by" >&2
  exit 1
fi

if [[ "$AMEND" -eq 1 ]]; then
  TREE=$(git rev-parse 'HEAD^{tree}')
  PARENT=$(git rev-parse 'HEAD^')
  NEW=$(git commit-tree "$TREE" -p "$PARENT" -F "$MSG_FILE")
  git reset --hard "$NEW"
else
  if git diff --cached --quiet; then
    echo "Nothing staged. Use git add first." >&2
    exit 1
  fi
  TREE=$(git write-tree)
  if git rev-parse --verify HEAD >/dev/null 2>&1; then
    PARENT=$(git rev-parse HEAD)
    NEW=$(git commit-tree "$TREE" -p "$PARENT" -F "$MSG_FILE")
  else
    NEW=$(git commit-tree "$TREE" -F "$MSG_FILE")
  fi
  git reset --mixed "$NEW"
fi

git log -1 --format=medium
if git log -1 --format=%B | grep -qi 'co-authored-by'; then
  echo "ERROR: commit still contains Co-authored-by" >&2
  exit 1
fi