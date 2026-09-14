# Firefly

Firefly is a multi-chain Web3 social platform: one account across Farcaster, Bluesky, Lens, X and EVM/Solana wallets, with prediction markets, perps trading and direct messages built in. This monorepo holds the web app, the wallet, the DM and chat apps, the shared packages and the Cloudflare Workers behind them.

| Directory              | What it is                                                                  |
| ---------------------- | --------------------------------------------------------------------------- |
| `apps/web`             | The main site, Next.js 16 App Router                                        |
| `apps/wallet`          | Firefly Wallet, betting and perps, TanStack Start on Vite                   |
| `apps/dm`              | Direct messages, a Vite SPA embedded in the web app                         |
| `apps/chat`, `apps/ui` | AI chat on the `eve` agent backend; the design catalog                      |
| `packages/*`           | 22 `@dimensiondev/*` packages in an ESLint-enforced layer hierarchy         |
| `workers/*`            | Cloudflare Workers (bsky, farcaster, lens, x, ens, link-preview, og, ...)   |
| `e2e/`                 | Playwright: a hermetic suite that runs in CI and a CDP-attached local suite |
| `docs/`                | Architecture, i18n, domain model, ADRs                                      |

## Setup

1. Node from `.node-version`, pnpm `11.6.0` (`corepack enable` or `npm i -g pnpm@11.6.0`).
2. A GitHub token with `read:packages` in your user-level `~/.npmrc` (`//npm.pkg.github.com/:_authToken=...`): a few `@dimensiondev/*` dependencies come from GitHub Packages. Never put the token in the repo `.npmrc`.
3. `pnpm install`, then `pnpm packages:build` once (apps and workers import the built output of the workspace packages).
4. Env files for the dev servers: `.env.local` at the root and `apps/web/.env.local` (not in the repo; ask a teammate).
5. For e2e: `npx playwright install chromium` (the repo's `.npmrc` disables install scripts, so browsers are not downloaded automatically).

## Everyday commands

```bash
pnpm dev:apps          # web :3000, wallet :3001, chat :3002, dm :3003 (ui: run alone with -p)
pnpm typecheck         # TypeScript 7 native tsc --build
pnpm lint              # per-app ESLint via Turbo
pnpm lint:ci           # eslint over the whole repo, what CI runs
pnpm test              # Vitest per package
pnpm test:e2e:ci       # hermetic Playwright suite
pnpm code-health       # knip + jscpd
pnpm lingui            # extract and compile i18n catalogs
```

## Documentation

- `AGENTS.md` (root and per directory): conventions, rules and the map, written for humans and coding agents alike.
- `docs/architecture.md`: package layers, in-app layers, the custom ESLint rules and how to add a package.
- `docs/domain.md`: what the product is, sources and sessions, wallets, betting, perps, DMs, workers, releases.
- `docs/i18n.md`: Lingui workflow and catalog translation.
- `docs/adr/`: architecture decision records.
- `docs/lpt1-lens-post-tag-protocol.md`: the LPT-1 Lens post-tag protocol used for Orb comments.
- `CONTEXT.md`: domain glossary.

## Contributing

Branch from `origin/main` (`feat/...`, `fix/...`, `chore/...`, `refactor/...`); never commit on `main` or `released`. Commit messages and PR titles follow `type(scope): description`, with the Jira key appended to the PR title when there is one (`fix(web): ... (FW-1234)`). CI checks typecheck, eslint, test, code-health, the PR title format, the Jira key and the agent config. Issues live in Jira at `mask.atlassian.net`, project `FW`.

Deploys: `apps/web` and `apps/wallet` deploy through Vercel; workers deploy from `deploy-workers.yml` on push to `main`; packages are published to GitHub Packages by `publish-packages.yml`; the `released` branch tracks what is in production.
