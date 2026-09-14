---
name: code-review-pr
description: Review a Firefly PR or diff for security, correctness and repo conventions, and optionally post inline comments. Use when asked to review a PR, a branch or a diff in this repo.
---

# PR Code Review

Output in English. Base branch is `main`; the diff is `git fetch origin && git diff origin/main...HEAD`.

## Workflow

1. Check out the PR (`gh pr checkout <number>`) unless you are already on the branch. `git diff origin/main...HEAD --stat` for scope.
2. Triage which checks apply (table below) and read the matching reference file.
3. Run `bash .agents/skills/code-review-pr/scripts/check-diff.sh` (optionally with a base ref) for the mechanical convention checks, then read every changed file, not only the diff hunks. Further one-liners are in [references/quick-commands.md](references/quick-commands.md).
4. Fetch the PR's existing comments, bot and human, and evaluate each with full codebase context: confirm, enrich, or refute with evidence. Queries and the evaluation rules are in [references/pr-comments.md](references/pr-comments.md).
5. For a high-risk PR (security-sensitive paths, a large diff, layer-rule changes), get an independent second review: spawn a sub-agent with the diff and the checklist below if your harness supports sub-agents. A finding both reviews raise gets high confidence.
6. Report the findings, then offer to post inline comments for the ones above the threshold. Post only after the user confirms.

## Triage

| Changed files | Read |
| --- | --- |
| `package.json`, `pnpm-lock.yaml`, `patches/*.patch` | [security-and-supply-chain.md](references/security-and-supply-chain.md) |
| `**/auth/**`, `**/signer/**`, `**/wallet/**`, `**/session/**` | [security-and-supply-chain.md](references/security-and-supply-chain.md) |
| Any `.ts` / `.tsx` with business logic | [code-quality-patterns.md](references/code-quality-patterns.md) |
| `apps/web/src/{components,modals,hooks,services,providers,store,helpers}/` | [firefly-patterns.md](references/firefly-patterns.md) |
| `apps/wallet/src/**`, `apps/chat/src/**`, `apps/dm/src/**`, `packages/ui/src/**` | [firefly-patterns.md](references/firefly-patterns.md), UI stacks section |
| `.github/workflows/*`, scripts | [firefly-patterns.md](references/firefly-patterns.md), Build & CI section |

For every PR, regardless of files: accidental commits (`.DS_Store`, `.env`, `.eslintcache`, `node_modules`), layer violations (`docs/architecture.md`; grep recipes in quick-commands.md), and whether the PR description matches the change.

Depth by risk: signer, wallet, session and `packages/web3` code line by line; auth, providers, stores and the lockfile in depth; UI, hooks and services at normal depth; docs, tests and type-only changes scanned for anomalies.

## Findings

Every finding names `file:line`, a priority, a confidence, what is wrong and why it matters, and a fix. Include a diff when the fix is mechanical: `console.*` to the project logger, missing `useEffect` cleanup, missing `.js` extension, `next/*` import to an ESM shim, `clsx` to `classNames`, unwrapped user-visible string, missing `memo`, misplaced `'use client'`. Don't draft diffs for changes that need business context or an architectural decision.

- Priority: High = build failure, security, data loss, crash (must fix before merge). Medium = runtime bug, wrong behavior, maintainability (should fix). Low = nice-to-have.
- Confidence: High = verifiable from the code. Medium = likely, may be intentional. Low = heuristic, needs a human.

Report structure: overview (files, lines, risk level, affected surfaces, whether a second review and comment analysis ran), findings ordered by priority, an action-item table, a test plan, and a verdict (mergeable / needs changes / rework) with one sentence of reasoning. Refuted PR comments go in a short "comment noise" list with the evidence.

## Inline comments

Threshold: High priority at any confidence, or Medium priority with High confidence. At most five per PR. Ask the user first, then for each:

```bash
gh api repos/{owner}/{repo}/pulls/{pr_number}/comments \
  --field body="**<title>**: <description>

\`\`\`suggestion
<fix code>
\`\`\`" \
  --field path="path/to/file.tsx" --field line=42 --field side="RIGHT" \
  --field commit_id="$(git rev-parse HEAD)"
```

## Discipline

Read the code, not just the grep hits. Report only what you are confident about and lower the confidence otherwise. No style nitpicks; focus on security, correctness, architecture and performance. Three solid findings beat twenty marginal ones. When the diff is heavy on React or Next.js data fetching, check for request waterfalls, unnecessary client bundles and re-render causes.

## References

- [references/security-and-supply-chain.md](references/security-and-supply-chain.md): PII leakage, AuthN/AuthZ, supply chain, manifest permissions
- [references/code-quality-patterns.md](references/code-quality-patterns.md): hooks, race conditions, null safety, concurrent requests, error handling
- [references/firefly-patterns.md](references/firefly-patterns.md): layer rules, ESM shims, classNames, Lingui, memo, `'use client'`, UI stacks, CI
- [references/quick-commands.md](references/quick-commands.md): one-liners for automated checks
- `scripts/check-diff.sh`: report-only scan of the changed files for the mechanical convention rules
- [references/pr-comments.md](references/pr-comments.md): fetching and evaluating existing PR comments
- `code-quality`: the author-side version of the same rules
