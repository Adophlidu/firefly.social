# Batch Dependabot workflow

## 1. Inventory

```bash
gh pr list --author "app/dependabot" --state open --limit 100 \
  --json number,title,headRefName,url,files,commits
```

For each PR, record the package, old → new version (from the title), and which `package.json` / lockfile paths it touches:

```bash
gh pr view <N> --json title,files,commits \
  --jq '{title, files: [.files[].path], commits: [.commits[].messageHeadline]}'
```

## 2. Deduplicate

Dependabot often opens both a root bump and per-directory copies (e.g. `postcss` in `/apps/web`, `/apps/chat`, … plus a multi-app PR). Keep one logical bump per package (and per distinct version target). Prefer the PR that already updates `pnpm-lock.yaml` when choosing which files to mirror; still close every PR number.

Also skip PRs that are already merged or closed by the time you act.

## 3. Risk gates — stop and ask

| Situation | Action |
| --------- | ------ |
| Patch only (`x.y.Z → x.y.Z'`) | Proceed |
| Minor (`x.Y → x.Y'`) | Proceed only if the user asked to include minors, or confirm first |
| Major (`X → X'`) | Ask; do not include by default |
| Version goes **down** (downgrade) | Ask; usually keep the higher version already on `main` |
| Touches `pnpm-workspace.yaml` overrides / `packageExtensions` / `catalog` | Ask |
| Single PR is a GitHub Action bump (`.github/workflows`) | Include only if it is in the open Dependabot set and still a patch; otherwise leave it alone |

When in doubt, leave the risky PR open and batch the rest; say so in the new PR body.

## 4. Branch hygiene

```bash
# Must be clean — stash or stop if not
git status
PREV_BRANCH=$(git branch --show-current)
git fetch origin main
git checkout -b chore/batch-dependabot-patches origin/main
```

If `chore/batch-dependabot-patches` already exists locally or remotely, use a dated suffix (`chore/batch-dependabot-patches-YYYYMMDD`).

## 5. Apply bumps

Update the `package.json` files Dependabot would have changed to the target versions (caret/`>=` style already used in each file — do not rewrite range operators).

Then:

```bash
pnpm install
```

Check that `pnpm-lock.yaml` actually moved the resolved versions. Specifier-only edits sometimes leave the lockfile on the old resolve; force those packages:

```bash
pnpm --filter <workspace-package-name> update <pkg>@<exact-version>
# or, when many workspaces declare the same dep:
pnpm update <pkg>@<exact-version> -r --filter <pattern>
```

Confirm with:

```bash
git diff --stat
git diff pnpm-lock.yaml | rg '^[+-].*(specifier:|version:|<pkg>@)' | head
```

Reject unrelated lockfile churn (peer identity flips, unrelated package drops). If `pnpm install` rewrites large unrelated sections, stop and either regenerate from a fresh `origin/main` checkout or ask the user.

## 6. Commit

```bash
npx prettier --write <touched package.json files>
git add <paths>
git commit -m "$(cat <<'EOF'
chore(deps): batch weekly Dependabot patch upgrades

EOF
)"
```

One commit. No body required beyond the subject unless a downgrade exception needs a note.

## 7. Push and open PR

```bash
git push -u origin HEAD
gh pr create --base main --title "chore(deps): batch weekly Dependabot patch upgrades" --body "$(cat <<'EOF'
…see pr-body.md…
EOF
)"
```

## 8. Close originals

For each superseded PR number `N`:

```bash
gh pr comment "$N" --body "Superseded by #<NEW> (batched Dependabot upgrades). Closing this PR."
gh pr close "$N" --comment "Closed in favor of #<NEW>."
```

If a PR is already closed (race with auto-close / another actor), continue. Re-list open Dependabot PRs at the end — expect `[]`.

## 9. Restore and report

```bash
git checkout "$PREV_BRANCH"
```

Tell the user: new PR URL, list of bumps, closed PR numbers, and any Dependabot PRs left open (with why).

## Pitfalls

- **Overlapping postcss / virtuoso / eve PRs**: one lockfile update covers them; still close every number.
- **Wallet Vite-style traps**: Dependabot has proposed downgrades across major lines before (#12195 kept Vite 8). Always compare against current `main`, not only the PR title's "from" version.
- **Overrides in `pnpm-workspace.yaml`**: importers may show `specifier: '>=…'` from overrides while apps declare `^…`. Bumping the app `package.json` is still required for Dependabot parity; force-update if the lockfile resolve does not move.
- **Do not run** typecheck / lint / tests for this skill unless the user asks.
- **Do not merge** the batch PR unless asked; CI + reviewers own that.
