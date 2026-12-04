---
name: pkg-upgrade-review
description: Reviews a package version bump by diffing the two versions' source and tracing call sites, then writes a compatibility report. Use when reviewing a Dependabot PR or any change to pnpm-lock.yaml.
disable-model-invocation: true
---

# Package Upgrade Review

Evaluates npm package version upgrades by performing source-level diff analysis, tracing all call sites, and producing a structured compatibility report.

**Output language**: English.

## Quick Reference

| Topic           | Guide                                               | Description                       |
| --------------- | --------------------------------------------------- | --------------------------------- |
| Review workflow | [review-workflow.md](references/review-workflow.md) | Step-by-step review process       |
| Report template | [report-template.md](references/report-template.md) | Output format and risk guidelines |
| Example report  | [example-report.md](references/example-report.md)   | Sample report                     |

## When to Use

- Dependabot PRs that bump dependency versions (weekly, `.github/dependabot.yml`)
- Manual `pnpm up` or `pnpm add` changes
- Any PR that modifies `pnpm-lock.yaml`
- When the team needs to understand what actually changed inside a package before merging

## Workflow Overview

1. **Identify** the package name and version range (old → new)
2. **Download** both versions and extract them (`scripts/diff-versions.sh`)
3. **Diff** source code between versions (focus on JS/TS, not metadata)
4. **Classify** changes: API signature, return value, new exports, removed exports, behavior changes
5. **Search** project source code for direct imports/usage across `apps/*` and `packages/*`
6. **Search** `node_modules` for indirect usage via intermediate packages
7. **Trace** each call site to verify argument usage and compatibility
8. **Assess** compatibility risks: signature, return type, return content, side effects
9. **Generate** structured report to `node_modules/.cache/pkg-upgrade/`
10. **Post** the full report as a PR comment via `gh pr comment`

## Key Commands

`scripts/diff-versions.sh` does steps 2 through 6 in one go: it downloads both versions from the registry configured for the package (`npm pack` honours `.npmrc`, so `@dimensiondev/*` comes from GitHub Packages), extracts them under `node_modules/.cache/pkg-upgrade/`, prints the `package.json` and file-list diffs, a unified diff of the published JS/TS/d.ts (source maps, tests and docs skipped; also saved next to the extracted trees), then the direct import sites across `apps/*`, `packages/*` and `workers/*` and the indirect importers under `node_modules`.

```bash
bash .agents/skills/pkg-upgrade-review/scripts/diff-versions.sh <package> <old-version> <new-version>
bash .agents/skills/pkg-upgrade-review/scripts/diff-versions.sh @isaacs/brace-expansion 5.0.0 5.0.1

# Registry metadata for the new version
npm view <package>@<new-version> deprecated dist.integrity
```

Read the diff and every call site the script lists before classifying the change; the script finds them, it does not judge them.

## Report Output

- **Local file**: `node_modules/.cache/pkg-upgrade/<package-name>-<old>-to-<new>.md`
- **PR comment**: post the full report on the PR with `gh pr comment`

## Related Skills

- `batch-dependabot-prs` — fold open Dependabot PRs into one patch PR and close the originals
- `code-review-pr` — full PR code review (security, code quality, layer rules)
