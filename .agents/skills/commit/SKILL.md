---
name: commit
description: Commit the current changes with Firefly's conventional-commit format after typecheck and lint pass. Use when the user asks to commit; use create-pr for the full push-and-PR flow.
disable-model-invocation: true
---

# Commit

1. `git branch --show-current`. On `main` or `released`, stop and create a branch first (`feat/`, `fix/`, `chore/`, `refactor/`, `docs/` + short description derived from the change).
2. `git status`. If nothing is staged, stage the modified files with `git add -u`.
3. Run `npx prettier --write` on the staged files (the maintenance bot only formats `main` and `released`, not PR branches), then `pnpm typecheck` and `pnpm lint`. If a check fails, fix the cause or ask the user; never bypass with `--no-verify`.
4. `git diff --staged` to read the change. If it mixes unrelated concerns, propose splitting it into separate commits.
5. Commit as `type(scope): description`.

## Format

- Types: `feat`, `fix`, `chore`, `refactor`, `docs`, `style`, `test`, `perf`, `ci`, `build`, `revert`.
- Scope is the app or package name: `web`, `wallet`, `chat`, `dm`, `ui`, `utils`, `constants`, `hooks`, `web3`, ...
- First line at most 72 characters; English.
- One commit per logical concern.
- No AI attribution lines (`Co-Authored-By: Claude`, session links, ...).
