# apps/cs2-major-2026

Standalone campaign microsite for the PGL CS2 Major Singapore 2026 prediction event (FW-8414), cloned from the LoL Worlds scaffold (now `apps/campaigns/src/app/lol-worlds`) with the bracket and leaderboard ported from the TI2026 (`DimensionDev/the-international-2026`) repo. The root `AGENTS.md` describes repo-wide conventions; this is the map.

- Single route: `src/app/page.tsx` → `Cs2Page` (Hero with the four CTA states / 2 Ways to Win / bracket / PnL leaderboard / My Rewards view). Everything renders client-side; `src/app/layout.tsx` only wires providers.
- Served under `basePath: /cs2-iframe`. apps/web embeds it at `firefly.social/event/cs2` through `RoutedActivityIframeModal` + the `/cs2-iframe` entry in `apps/web/.next-config/rewrite.config.json`; for embedded local QA point the same path at `localhost:3007` in the git-ignored `rewrite.config.dev.json`.
- i18n is **next-intl**, not Lingui (`src/messages/*.json`, same cookie/`Accept-Language` resolution and `LanguageSync` as `apps/campaigns`).
- Env comes from `@dimensiondev/envs/cs2-major-2026`. Server-only `PANDASCORE_API_KEY` (and optional `PANDASCORE_CS2_SERIE_ID` to pin the serie) feed the bracket; without the key the bracket route serves an all-TBD skeleton.
- Backend selection, auth, bridges and the provider shell come from `@dimensiondev/campaign` (`src/configs/campaign.ts`), like `apps/campaigns`: the backend is chosen at runtime from the hostname.
- Campaign APIs: `/v1/cs2-major/{state,join,leaderboard}` (`src/services/cs2Major/`) drive the phase, countdown, join flag, qualification and PnL board; state and leaderboard send the token only when signed in. Times and prizes come from these responses, never from constants. Reward history stays on the shared `/v1/polymarket/activity/reward` with `activity_name=cs2` (`src/services/polymarket/activity.ts`). There is no daily check-in strip: `user_daily_task` lists calendar days, not match days. Leaderboard rows open the predictor's prediction profile: on the web `/profile/firefly/<accountId>/trades/predictions` (NAVIGATE in the embed, new tab standalone); in the native app `/polymarket/profile/<proxyAddress>` like lol-worlds-2026, falling back to the web URL while the leaderboard omits `proxyAddress`.
- Bracket: `src/app/api/bracket/route.ts` → `src/services/bracket/`. PandaScore has no round field, so `swiss.ts` replays finished matches to place each one by its teams' W-L record; `playoffs.ts` sorts by match name. Polymarket links are matched by team pair from gamma `tag_slug=counter-strike-2` (`polymarketSlugs.ts`). These are pure and unit-tested (`pnpm --filter @dimensiondev/firefly-cs2-major-2026 test`).
- The default bracket stage dates live in `src/constants/cs2Config.ts`.
- Dev on :3007 (`pnpm --filter @dimensiondev/firefly-cs2-major-2026 dev`).
- Deploys from its own Vercel project (`firefly-cs2-major-2026.firefly.social`), not the repo's main project.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
