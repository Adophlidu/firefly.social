# Execution plan templates

Pick the template that matches the classification from `jira.md`. Ground file paths and the root-cause hypothesis in real code exploration before drafting; don't speculate about paths.

Both templates end with a "Wallet interactions required" section. Fill it in every time, even if the answer is "None": it decides whether verification can stay hermetic (Tier 1) or needs the user's Chrome (Tier 2), and where the browser walk has to pause for the user. See `browser-verification.md`.

## Bug plan

```markdown
## Bug Fix Plan — FW-NNNN: <title from Jira>

### Symptom (from Jira)
<one paragraph, quoting the reporter where useful>

### Reproduction steps
1. ...
2. ... → observed: ... | expected: ...

### Affected surface
- Surface: apps/web | apps/wallet | apps/dm | apps/chat | packages/<name> | workers/<name>
- Likely entry points: `path/to/file.tsx:LINE`, `path/to/other.ts`

### Hypothesised root cause
<short paragraph grounded in reading the code>

### Proposed fix
<name the file(s); describe the change in 2–4 bullets>

### Risk
- Level: Low / Medium / High
- Blast radius: <features / users touched>
- Regressions to watch: <list>

### Layer / restricted-pattern checks
<only the items from the list below that this change touches>

### Wallet interactions required
<see the checklist below, or "None — no wallet interactions in this flow.">

### Verification (run by the agent, not the user)
- [ ] typecheck / lint / test pass for the affected package(s)
- [ ] Regression spec at `e2e/hermetic/<key>.spec.ts` walks the reproduction steps against the stubbed backend; fails before the fix, passes after
- [ ] `pnpm test:e2e:ci` passes (new spec and existing suite)
- [ ] Tier 2, only for steps that need the real wallet or OAuth: dev server on localhost, Chrome reachable over CDP, logged-in state present, those steps walked in the user's Chrome with screenshots
- [ ] Each wallet popup listed above was paused on and confirmed by the user
- [ ] No new browser console errors during the walk
- [ ] Unit regression test at `path/to/test.ts` when the root cause lives in a helper, hook or service

### Open questions for the user
<ambiguities, or leave empty>
```

## Feature plan

```markdown
## Feature Implementation Plan — FW-NNNN: <title from Jira>

### Requirement summary (from Jira)
<one paragraph, plain language>

### Acceptance criteria
- [ ] <criterion 1, from Jira>
- [ ] <criterion 2>

### Design reference
- Figma: <URL from the issue, or "TBD — ask user">
- Screenshot/attachment: <URL or "none">

### Affected surface
- Primary surface: apps/web | apps/wallet | apps/dm | apps/chat | packages/ui | <other>
- Why: <one sentence>

### Files to create
- `path/new-component.tsx` — <purpose>

### Files to modify
- `path/existing.tsx:LINE` — <what changes>

### Implementation strategy
<3–6 bullets. For UI work follow the three passes from `implementing-figma-designs`: UI with mock data, then i18n, then real data.>

### Layer / restricted-pattern checks
<only the items from the list below that this change touches>

### Wallet interactions required
<see the checklist below, or "None — no wallet interactions in this flow.">

### Verification (run by the agent, not the user)
- [ ] typecheck / lint / test pass for the affected package(s)
- [ ] One spec per acceptance criterion with a user-visible flow under `e2e/hermetic/`, backend stubbed; `pnpm test:e2e:ci` passes
- [ ] Tier 2, only for criteria that need the real wallet or OAuth: dev server on localhost, Chrome reachable over CDP, logged-in state present, those criteria walked in the user's Chrome with screenshots
- [ ] Each wallet popup listed above was paused on and confirmed by the user
- [ ] Each criterion's finished state compared against the Figma node (if any); visual deltas listed or "no notable diffs"
- [ ] No new browser console errors during the walk
- [ ] New i18n ids appear in the app's `src/locales/en/messages.po` after `pnpm lingui` (CI also runs this)

### Open questions for the user
<ambiguities, or leave empty>
```

## Layer / restricted-pattern checks

The full rules are in `AGENTS.md` and `docs/architecture.md`; list in the plan only the ones the change touches.

- Cross-package layer direction (`docs/architecture.md`): Layer 1 packages don't import siblings; `@dimensiondev/ui` (Layer 1.5) is imported by apps only. ESLint fails on a violation.
- In-app layer direction in apps/web (`components/modals → hooks → services/providers → store → helpers`): an ESLint error (`import/no-restricted-paths`); a new edge pointing the wrong way needs a different home for the code, not a suppression.
- Class names: `classNames` from `@dimensiondev/utils/classNames` in apps/web (and the other Tailwind apps); `cn` from `#/lib/utils.js` in apps/wallet. Never `clsx` directly or template literals.
- Shared components: check `packages/ui/src/` before adding one to an app, and put a prop-driven, presentational component there when more than one app needs it (`docs/adr/0004-shared-ui-component-package.md`).
- `#/` imports with `.js`, no relative `../`; `next/image` / `next/link` / `next/dynamic` through the `#/esm/*` shims; `useRouter` from `@bprogress/next` (apps/web).
- Env access only through the app's own `@dimensiondev/envs/<app>` entry (ESLint rule per app).
- apps/web: the wagmi / AppKit stack is reachable only through `configs/wagmiClientLoader.ts`; a raw `import('#/configs/wagmiClient.js')` elsewhere inflates every page's client bundle (ESLint rule).
- User-visible strings through Lingui macros (`docs/i18n.md`); Lingui only scans the configured directories.
- `'use client'` first line then a blank line; page components in `app/` stay server components unless they need hooks or handlers; `memo()` around non-trivial components.

## Wallet-interaction checklist

List every step or criterion that opens a wallet popup. One line per popup:

- `Step N: Connect wallet (no signature) — network: <chain>`
- `Step N: Sign-in with Ethereum / personal_sign (read-only signature)`
- `Step N: eth_sendTransaction — network: <chain>, approx. gas: <value>; must be a testnet or a clearly labelled throwaway wallet`
- `Step N: Approve token / set allowance — token: <name>, spender: <contract>`

Any listed step is Tier 2: the agent pauses before it and waits for the user to confirm in the wallet; it never clicks through a wallet popup itself. Steps not listed here stay in the hermetic suite. See `browser-verification.md`.
