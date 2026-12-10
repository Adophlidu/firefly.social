# AGENTS.md

Guidance for AI coding agents (Claude Code, Codex, Cursor and others) working in this repository. `CLAUDE.md` imports this file, so edit only this one. Every line here is loaded into every session: keep it short and put detail in `docs/` or in the nested `AGENTS.md` of the directory it concerns.

## Repository

Firefly is a multi-chain Web3 social platform for Farcaster, Bluesky, Lens and EVM/Solana wallets. pnpm workspaces + Turbo, Node from `.node-version`, `pnpm@11.6.0` pinned via `packageManager` (no npm or yarn).

| Directory              | What it is                                                                                                            | Nested guide                    |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| `apps/web`             | The main site: Next.js 16 App Router, Tailwind, ~3k source files                                                      | `apps/web/AGENTS.md`            |
| `apps/wallet`          | Wallet and perps trading: TanStack Start on Vite, shadcn/ui + `@dimensiondev/ui`                                      | `apps/wallet/AGENTS.md`         |
| `apps/dm`              | Direct messages: browser-only Vite SPA embedded through an iframe bridge                                              | `apps/dm/AGENTS.md`             |
| `apps/chat`, `apps/ui` | Small Next.js apps: AI chat on the `eve` agent backend; the design catalog                                            | their `AGENTS.md`               |
| `apps/campaigns`       | Every campaign page, one folder each, embedded via `/event/<slug>`; start new campaigns here, not in a new app        | `apps/campaigns/AGENTS.md`      |
| `apps/cs2-major-2026`  | CS2 Major Singapore 2026 prediction-campaign microsite, embedded via `/event/cs2`                                     | `apps/cs2-major-2026/AGENTS.md` |
| `apps/about`           | Static marketing site at `/about`: Next.js + Panda CSS                                                                | `apps/about/AGENTS.md`          |
| `packages/*`           | 28 `@dimensiondev/*` packages in an ESLint-enforced layer hierarchy                                                   | `packages/AGENTS.md`            |
| `workers/*`            | 20 Cloudflare Workers (bsky, farcaster, lens, x, ens, link-preview, og, ...) plus the `shared` and `client` libraries | `workers/AGENTS.md`             |
| `e2e/`                 | Playwright: hermetic CI suite plus a CDP-attached local suite                                                         | `e2e/AGENTS.md`                 |

## Setup

- `@dimensiondev/perps-core`, `perps-react` and `kline-*` come from GitHub Packages (`.npmrc` maps the scope there). `pnpm install` needs a GitHub token with `read:packages` in your user-level `~/.npmrc` as `//npm.pkg.github.com/:_authToken=...`. Never put a token in the repo `.npmrc`.
- pnpm runs dependency install scripts only for packages marked `true` under `allowBuilds` in `pnpm-workspace.yaml` (the `ignore-scripts` line in `.npmrc` applies to npm, not pnpm); ask before adding one. Playwright browsers are not installed automatically: run `npx playwright install chromium` once before e2e.
- Tools the skills assume: `jq` (used by the git-safety hook), the Atlassian MCP server (Jira) and the Figma MCP server (designs), configured in your own harness. Codex users also need `[features] codex_hooks = true` in `~/.codex/config.toml` for the shared hook to run.
- The dev servers need env files that are not in the repo (`.env.local` at the root and `apps/web/.env.local`; ask a teammate). Without them `next dev` never becomes ready and the hermetic e2e suite times out after 180 s. `packages/envs` validates the schema at startup.
- After `pnpm install`, run `pnpm packages:build` once: apps and workers import the built output of the workspace packages, and `next dev` fails with "Can't resolve '@dimensiondev/...'" without it. Re-run it after changing a package that another workspace consumes.

## Verification

CI blocks on `typecheck`, `eslint`, `test`, `code-health` (knip + jscpd), the conventional-commit PR title, the Jira key check (auto-labels `no-jira` when there is no ticket), and the agent-config check. Local checks have no production access; run the ones your change touches and say which ran.

```bash
pnpm typecheck        # TypeScript 7 native tsc --build (typescript@7 via pnpm dlx), not tsgo/tsc from node_modules
pnpm lint             # per-app ESLint scripts via Turbo (quick; skips workers, packages without a lint script, rules/, e2e/)
pnpm lint:ci          # what CI runs: eslint over the whole repo; run this before pushing
pnpm test             # Vitest once per workspace (apps/web/tests, apps/wallet/test, apps/dm/tests, apps/chat/src/**/*.test.ts, packages/*)
pnpm --filter @dimensiondev/firefly-web exec vitest run tests/<path>   # one test file
pnpm test:e2e:ci      # hermetic Playwright suite (default e2e for agents; see e2e/AGENTS.md)
pnpm code-health      # knip (unused files fail) + jscpd
pnpm dev:apps         # dev servers: web :3000, wallet :3001, chat :3002, dm :3003, cs2-major-2026 :3007, campaigns :3008 (ui has no fixed port and collides with web; run it alone with -p)
pnpm lingui           # extract/compile i18n catalogs for every app
node .github/scripts/validate-agent-config.mjs   # after editing AGENTS.md, docs/ or .agents/
```

## Reference docs

Read the one your task needs, not all of them.

- `docs/architecture.md` when adding an import across layers or packages, when ESLint reports a layer violation, when creating a package, or when opening a modal from a non-component layer.
- `docs/i18n.md` when adding or changing user-visible strings or translating catalogs.
- `/ui/llms.txt` (`https://staging.firefly.social/ui/llms.txt`; source `apps/ui/src/app/llms.txt/route.ts`) first when you need a UI component: it indexes every `@dimensiondev/ui` component with its import path, and links each one as Markdown (`/ui/<category>/<component>.md`) with usage, anatomy, props and accessibility notes.
- `apps/ui/src/app/guidelines/using-components` (served at `/ui/guidelines/using-components`) before styling anything in an app: call sites use `@dimensiondev/ui` only. The rules for button, icon button, tabs, badge, loading, skeleton, empty state, snackbar and menu are the "Guidelines" section of each component's page (e.g. `/ui/buttons/action-button#guidelines`; source in `apps/ui/src/components/catalog/guidelines/`); modal and placeholders keep their own pages under `apps/ui/src/app/guidelines/`.
- `docs/adr/` before changing an area an ADR covers: X session handling (0001, 0002), the Firefly Lens account (0003), `@dimensiondev/ui` and which apps may import it (0004, 0005, 0007, 0008, 0009), apps/ui category URLs (0006), package layer assignment (0010), the icon set (0011), Takes on the Lens Tag Protocol (0012).
- `docs/domain.md` for what the product is: sources, sessions, wallet, betting, perps, DMs, the request path, releases.
- `docs/github-issues.md` when opening a GitHub issue (which template, title prefix, parent/child rules).
- `CONTEXT.md` for the domain glossary; use its terms in code, issues and PRs.
- The header comment of each rule in `rules/*.mjs` explains why that ESLint rule exists.

## Rules ESLint enforces

`pnpm lint` fails on these; fix the code, don't suppress the rule.

- Internal imports use the `#/` alias with a `.js` extension: `import { Foo } from '#/components/Foo.js'`. No relative `../` imports.
- In apps/web, `next/image`, `next/link` and `next/dynamic` are imported through `#/esm/Image.js`, `#/esm/Link.js` and `#/esm/dynamic.js`; `next/navigation.js` is imported directly except `useRouter`, which comes from `@bprogress/next`, and `usePathname`, which comes from `#/esm/navigation.js` (strips the locale prefix prerendered pages carry during SSR).
- In-app layers in apps/web: `helpers → store → services/providers → hooks → components/modals/app` only import downward; React contexts live in `contexts/` and feature-bound hooks next to their feature (`components/<Feature>/hooks/`).
- Cross-package layers: a package never imports a sibling of its own layer or anything above it (`enums` is the base everyone may import; `ui`, `auth`, `miniapps`, `web3` are Layer 1.5, may import each other, and only apps depend on them). Map in `docs/architecture.md`.
- Each app reads env through its own `@dimensiondev/envs/<app>` entry (`web`, `wallet`, `dm`, `cs2-major-2026`, `campaigns`).
- A modal's title bar comes from the `@dimensiondev/ui/Modal` shell (`title` + `enableClose`/`enableBack`, actions in `titleActions`) or from `ModalTitle`; no `CloseButton`, `BackButton` or `DialogTitle` inside a bare `<Modal>`.
- In apps/web, the wagmi/AppKit stack is reached only through `configs/wagmiClientLoader.ts`; a raw `import('#/configs/wagmiClient.js')` elsewhere adds ~540 KB to every page.

## Conventions ESLint does not enforce

- Class names: `cn(...)` from `@dimensiondev/utils/cn` in every app, apps/wallet included. No `clsx`, `cx`, template literals or local `cn` re-export wrappers.
- Client components start with `'use client'`, a blank line, then imports. Page components in `app/` stay server components unless they need client APIs.
- Non-trivial components are wrapped with `memo()`: `export const Foo = memo(function Foo(props) { ... })`.
- User-visible strings go through Lingui: `<Trans>` from `@lingui/react/macro` in JSX, `` t`...` `` from `@lingui/core/macro` in JS. Every new `msgid` needs a translation in every locale; a missing one renders as a hash id.
- Icons come only from `@dimensiondev/icons` (`import { HomeIcon } from '@dimensiondev/icons/HomeIcon'`); no external icon packages and no loose `.svg` icons. A missing glyph is added with the `design-icon` skill. Brand marks and illustrations stay in `@dimensiondev/assets`.
- Before adding a component to an app, check `packages/ui` and the app's `components/` for an existing one; shared Tailwind components belong in `packages/ui` (ADR 0004). Before adding a helper, search `apps/web/src/helpers/` and `packages/utils`. A new helper gets a test next to the existing ones.
- Nothing imports `react-native`, `tamagui` or `@dimensiondev/rn-ui`; an architecture test in `apps/web/tests/architecture/` fails if it does.
- No `as any`. `@ts-expect-error` needs a trailing comment saying why.
- Code comments and committed docs are in English.
- Adding an npm dependency needs the user's approval.

## Use standard components

Call sites in `apps/*` use `@dimensiondev/ui` components and their variants/props only. No hardcoded appearance (`bg-*`/`text-*` colours, hex, ring/shadow, size/radius overrides for look) and no private class constants in apps; layout-only classes (`flex`, `gap`, margin, width) are fine. Fix wrong look or a11y inside the standard component or the design token so every usage inherits it — never override at the call site. When something needed does not exist, add a variant/prop/component in `packages/ui`, export it in `packages/ui/package.json` (check the `.ts` vs `.tsx` mapping), and in the same PR add an `apps/ui` catalog entry, a guidelines specimen (a `*Guidelines.tsx` in `apps/ui/src/components/catalog/guidelines/`, registered in `guideline-bodies.tsx` and `merged-guidelines.ts`) and a `component-guidelines.ts` mapping. Source of truth: the `/ui` catalog, whose component pages carry their own guidelines (index: `/ui/llms.txt`), and `/ui/guidelines/using-components`.

## Git and PRs

- Base branch is `origin/main`. Never commit on `main` or `released`; create a `feat/...`, `fix/...`, `chore/...` or `refactor/...` branch first.
- Commit messages and PR titles use `type(scope): description`. When the work has a Jira issue, append its key to the PR title: `fix(web): description (FW-1234)`.
- Run `npx prettier --write` on the files you changed (and `pnpm lingui` when strings changed) before committing; the maintenance bot only formats `main` and `released`, not PR branches.
- Adding an env var: declare it in the app's schema in `packages/envs/src/<app>.ts`, then add the value to the local env file (`.env.local` / `apps/web/.env.local`) and to the Vercel project; ask before editing `.env*` files.
- Adding a page: apps/web routes live under `src/app/[locale]/<group>/` (groups in `docs/domain.md` §9) and may need entries in `src/proxy.ts`; apps/wallet routes are flat files under `src/routes/` and the router plugin regenerates `routeTree.gen.ts` on `dev`.
- PR bodies follow `.github/PULL_REQUEST_TEMPLATE.md`: `Closes FW-XXXX` first, Description, Screenshots for visual changes, then the `Ready?` checklist. Passing `--body` to `gh pr create` replaces the template, so reproduce it. Tick "Manually verified" only when the user says they did.
- Run a review pass on the diff before opening a PR; the `code-review-pr` skill has the Firefly checklist and a `scripts/check-diff.sh` that flags the mechanical violations.
- Product issues live in Jira at `mask.atlassian.net`, project `FW`. Use the Atlassian MCP tools when available; otherwise ask the user to paste the issue. Engineering GitHub issues (investigate / audit / plan / feat / fix / tracking / notes / qa) use the templates in `.github/ISSUE_TEMPLATE/`; see `docs/github-issues.md`.

## Working style

- Do the task as asked. No drive-by refactors, renames or clean-ups outside the change.
- For a feature that spans several files, post a short plan and wait for the user's go-ahead before writing code. A single-file fix does not need a plan.
- When the user reports that a fix did not work, form a new hypothesis about the root cause instead of retrying the same change with small tweaks.
- For a visual bug, confirm the surface (which app) and expected vs actual behavior before changing code.
- A claim about how a framework behaves (Next, React), from a sub-agent, a reviewer or your own reading of its source, is a hypothesis: confirm it in the running app before building on it, above all when it is the reason to delete a safeguard.
- A design that changes after review is reviewed and tested again. Test what can vary, not what is convenient to click: for a URL-driven page, one "change it, then go back" case per part (path, query, source).
- Dev servers, tests, lint and the hermetic e2e suite are safe to run without asking. Confirm before pushing, force-pushing, editing `.env*` files, deploying a worker, or sending an on-chain transaction.

## Skills

Reusable workflows live in `.agents/skills/<name>/SKILL.md` (`.claude/skills` is a symlink to the directory): `commit`, `create-pr`, `code-review-pr`, `code-quality`, `resolve-jira-issue`, `monitor-pr-ci`, `pkg-upgrade-review`, `batch-dependabot-prs` (fold open Dependabot PRs into one), `implementing-figma-designs`, `design-icon` (add a glyph to the icon set), `ff-spec` (requirement to spec), `test-handoff` (prompt a testing agent with the current changes and read its report back) and `audit-agent-docs`. Each `SKILL.md` says when it applies. Claude Code exposes them as `/<name>`, Codex as `$<name>`; if your harness does not list them, open the file by path. `commit`, `create-pr`, `monitor-pr-ci`, `pkg-upgrade-review`, `batch-dependabot-prs` and `audit-agent-docs` push, post or edit shared state: run them only when the user asks, whether or not your harness enforces the `disable-model-invocation` flag.
