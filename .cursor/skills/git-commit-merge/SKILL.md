---
name: git-commit-merge
description: >-
  Love Match 100 git: commit on a feature branch only, merge main via PR, never
  Co-authored-by. Use when user says закоммить, commit, merge в main, merge to main,
  push, PR, or коммит.
---

# Git: commit and merge (Love Match 100)

## Triggers

User says (RU/EN): **закоммить**, **commit**, **закоммить и смержи в мейн**, **merge в main**, **merge to main**, **запушь**, **сделай PR** — follow this skill.

## Hard rules

1. **Never edit files on `main`.** First `git fetch origin`; if on `main`, `git checkout -b fix/…` or `feat/…` or `chore/…` from updated `main`, then change files. Uncommitted work started on `main` is moved onto that branch immediately. Do not keep editing on `main`.
2. **Never** `git commit` on `main`. Never push commits directly onto `main` without a branch + merge.
3. **Never** `Co-authored-by` / `--trailer` / bot or IDE as co-author. Author is only the repo human.
4. **Commits** only via `scripts/git-commit.sh` (bypasses IDE trailer injection). **Do not** use bare `git commit` from the agent shell.

## «Закоммить» (commit only)

1. `git fetch origin`
2. If on `main`: `git checkout -b fix/…` or `feat/…` from updated `main`
3. `git add` (only intended files; not `.env`, not `dist-aab/`)
4. Write message to a temp file (no co-author lines)
5. `scripts/git-commit.sh -F /path/to/msg.txt`
6. `git push -u origin HEAD`
7. Tell user branch name and that **main is unchanged** until they ask to merge

## «Закоммить и смержи в мейн»

Do everything in **commit only**, then:

1. `gh pr create --base main --head <branch> --title … --body …`
2. `gh pr merge --merge` (or squash if project prefers; default merge)
3. `git checkout main && git pull origin main`
4. Delete feature branch: `git branch -d <branch>` and `git push origin --delete <branch>` if still on remote

## Verify

After commit: `git log -1 --format=%B` must **not** contain `co-authored-by` (script checks this).

## Also see

Project rule: `.cursor/rules/git-main-via-branch.mdc` (always apply).