---
name: batch-dependabot-prs
description: Merges open Dependabot PRs into one patch-upgrade PR and closes the originals. Use when asked to batch, consolidate or combine Dependabot PRs.
disable-model-invocation: true
---

# Batch Dependabot PRs

Fold every open Dependabot PR into a single `chore(deps)` PR against `main`, then close the originals. Precedent: #12195, #12765.

Detail lives in [references/workflow.md](references/workflow.md) and [references/pr-body.md](references/pr-body.md). For judging a risky bump after the batch lands, use `pkg-upgrade-review`.

## Steps

1. **List** open Dependabot PRs (`gh pr list --author "app/dependabot" --state open`). Stop if none.
2. **Deduplicate** bumps (per-directory PRs are often subsumed by a root PR for the same package). Build the unique set of `package → old → new` and the PR numbers to close.
3. **Gate** before writing: stop and ask the user when any bump is major, proposes a downgrade, or changes an override in `pnpm-workspace.yaml`. Patch/minor only by default.
4. **Branch** from a clean tree: note the current branch, then `git fetch origin main && git checkout -b chore/batch-dependabot-patches origin/main`.
5. **Apply** the unique bumps in the relevant `package.json` files, then refresh the lockfile (`pnpm install`; if a resolved version did not move, `pnpm --filter … update <pkg>@<ver>`). Keep the diff limited to those bumps — no drive-by lockfile churn.
6. **Commit** one message: `chore(deps): batch weekly Dependabot patch upgrades`. Run `npx prettier --write` on the touched files first.
7. **Open** the PR (`gh pr create --base main`) with title matching the commit and body from [references/pr-body.md](references/pr-body.md). Include `Closes: #N …` for every superseded PR.
8. **Close** each original with a supersede comment pointing at the new PR (see workflow).
9. **Restore** the user's previous branch. Report the new PR URL and the closed numbers.

## Hard rules

- Run only when the user asks. This skill pushes and closes shared PRs.
- Base is always `origin/main`. Never commit on `main` / `released`.
- No AI attribution in the commit or PR body (`AGENTS.md`).
- Never tick "Manually verified" for the user.
- Do not merge the batch PR unless the user asks.
