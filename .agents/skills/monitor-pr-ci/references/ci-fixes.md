# Fixing Firefly CI failures

Firefly CI check names, the workflow each comes from, and where to start when one fails.

| Check name    | Workflow                                        | Start here                                                     |
| ------------- | ----------------------------------------------- | -------------------------------------------------------------- |
| `code-checks` | `.github/workflows/ci.yml`                      | one job running the ESLint, Typecheck, Unit tests, knip, jscpd and agent-config steps in order; open the run's Summary table (or the failed step) to see which step failed, then follow that step's section below |
| `pr-lint`     | `.github/workflows/pr-lint.yml`                 | one job, two steps: fix the PR title to `type(scope): description`, and append `FW-XXXX` to the PR title and body (or label the PR `no-jira` if it has no ticket) |

A rerun can expose a different failure in the same check once the first error is fixed. Treat every new failed-check result as a fresh item until no failed checks remain.

`maintenance.yml` also runs on every push to an open PR: it applies `pnpm lingui` and prettier and commits the result as the bot, then dispatches a `code-checks` run on that commit (a `GITHUB_TOKEN` push triggers the PR workflows but not `push` ones). It does not run again on its own commit. The push is rejected (and skipped) if the branch moved or was deleted while it ran. Pull before pushing a fix so you don't race that commit.

## code-checks: Validate agent config step

Run `node .github/scripts/validate-agent-config.mjs` locally; it prints every problem with the file it is in. The usual ones: a skill description over the length limit or with non-English text, a `SKILL.md` over the line limit, a broken `references/...` or `docs/...` link, a harness-specific tool name in a shared skill, a CI check missing from the table above, `CLAUDE.md` containing more than `@AGENTS.md`, or `.codex/hooks.json` drifting from `.claude/settings.json`. Fix the file it names; don't relax the validator.

## code-checks: Typecheck step

Run `pnpm typecheck` locally; it is faster than reading the CI log. Fix type errors at their source. Common causes: a missing `.js` extension on a `#/` import, and layer-rule violations surfaced by type-only imports (see `docs/architecture.md`).

## code-checks: ESLint step

Auto-fix only the files this PR changed. A repo-wide `--fix` sweeps unrelated files into the PR's commits.

```bash
git diff --name-only origin/main...HEAD -- '*.ts' '*.tsx' '*.js' '*.jsx' '*.mjs' '*.cjs' \
  | xargs -r npx eslint --fix
```

If something remains, read the violation and fix it by hand. The recurring Firefly ones:

- `no-relative-import-paths`: replace `../` with the `#/` alias (plus `.js` extension).
- cross-package layer violations from `eslint-package-layer-boundaries` (error) and in-app layer edges from `import/no-restricted-paths` (error): see `docs/architecture.md` for the fix patterns.
- direct `next/image` / `next/link` / `next/dynamic` imports: switch to `#/esm/Image.js`, `#/esm/Link.js`, `#/esm/dynamic.js`; `useRouter` comes from `@bprogress/next`.
- `clsx` or template-literal class names: switch to `classNames` from `@dimensiondev/utils/classNames` (apps/web, apps/chat, apps/dm, apps/ui) or `cn` from `#/lib/utils.js` (apps/wallet).
- env access outside the app's own `@dimensiondev/envs/<app>` entry (`eslint-envs-app-boundaries`).
- apps/web importing `#/configs/wagmiClient.js` directly instead of through `configs/wagmiClientLoader.ts` (`eslint-wallet-stack-lazy-boundary`).

## code-checks: Unit tests step

Run `pnpm test` locally, or a single file with `pnpm --filter @dimensiondev/firefly-web exec vitest run tests/<path>`. Fix the code under test, not the expectations, unless the expectation is what the PR intentionally changed.

## code-checks: knip and jscpd steps

Two tools, run in order by `pnpm code-health` (`knip.json` and `.jscpd.json` at the repo root):

- **knip.** Unused files are errors and fail the check; unused exports and types are only warnings. Run `pnpm knip` and read the "Unused files" section. A new file nobody imports is usually a wiring mistake (the import was never added, or a rename left the old file behind): import it from where it belongs, or delete it. Add a `knip.json` ignore or entry only for a file tooling loads without an import (a config, a generated file) and say why in the commit.
- **jscpd.** Fails when duplicated code exceeds 2.5% of the scanned source (blocks of 10+ lines / 70+ tokens; tests, `e2e/`, locales and generated files are ignored). Run `pnpm jscpd` and open `.jscpd-report/` for the pairs. Extract the shared block into a helper or component (check `apps/web/src/helpers/` and `packages/ui/src/` first) rather than lowering the threshold.

## pr-lint: Conventional commit format step

The PR title must be `type(scope): description`. Update it with `gh pr edit <PR> --title "..."`. The `commit` skill lists the accepted types and scopes.

## pr-lint: Jira issue key step

The PR title and body must contain an `FW-XXXX` key: `gh pr edit <PR> --title "fix(web): description (FW-1234)"` and keep `Closes FW-1234` as the first line of the body. If no Jira issue exists for the work, ask the user before inventing one; a PR that genuinely has no ticket (dependency bump, CI housekeeping) can be labelled `no-jira` to skip the step.

## Pre-existing or unrelated failures

If the same failure exists on `origin/main` (verify by checking out `origin/main` or grepping for the failing condition outside the PR diff), report it as a pre-existing blocker and ask the user whether to fix it in this PR or treat it as out of scope. For infra problems and flaky tests, report the details, suggest re-running, skipping or a manual fix, and ask how to proceed. Do not re-run checks (`gh run rerun`) unless the user asks.

## After a fix

- Commit as `fix: resolve CI <check-name> failure` (several CI fixes can share one commit). No AI attribution lines.
- Push to the PR branch. Never force-push or amend.
- Wait about 30 seconds for CI to restart, then go back to polling.
