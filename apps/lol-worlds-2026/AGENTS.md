# apps/lol-worlds-2026

Standalone campaign microsite for the LoL Worlds 2026 points contest (FW-8287). The root `AGENTS.md` describes repo-wide conventions; this is the map.

- Single route: `src/app/page.tsx` → `LolWorldsPage` (Hero / My Dashboard / Prize Matrix / Active Markets / Leaderboard / signup modal). Everything renders client-side; `src/app/layout.tsx` only wires providers.
- Served under `basePath: /lol-worlds-iframe` (next.config.ts). apps/web embeds it at `firefly.social/event/lol-worlds` through `RoutedActivityIframeModal` + the `lol-worlds-2026.firefly.social` rewrite in `apps/web/.next-config/rewrite.config.json`; for embedded local QA the git-ignored `rewrite.config.dev.json` points the same path at `localhost:3006`.
- i18n is **next-intl**, not Lingui — `docs/i18n.md` does not apply here. Locale is read per request in `src/i18n/` from the `locale` cookie, falling back to `Accept-Language`. The cookie is apps/web's own (shared through the same-origin rewrite, and it also holds locales this app lacks), so the server never writes it, messages live in `src/messages/*.json`, `LanguageSync` follows the native app's language through the native bridge. Do not "migrate" strings to `<Trans>` in this app.
- Env is read through `@dimensiondev/envs/lol-worlds-2026` (`NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_VERCEL_ENV`, `NEXT_PUBLIC_TELEMETRY`, `NEXT_PUBLIC_GA_ID`). Raw values only — the app passes them to `createCampaignApp` in `src/configs/campaign.ts`; the shared runtime (backend selection, auth, bridges, providers) is `@dimensiondev/campaign`, see its README.
- **Backend is chosen at runtime, not build time**: every environment embeds the same standalone domain, so `getFireflyApiUrl()` (`@dimensiondev/campaign/app/hosts`) maps the client hostname (prod hosts → `api.firefly.land`, everything else → `api-dev.firefly.land`; `?api=prod|dev` QA override, ignored on firefly.social so its session token never reaches api-dev; SSR falls back to `NEXT_PUBLIC_VERCEL_ENV`). `installFireflyDevKeyFetch` adds the `firefly_dev_key` header to api-dev requests.
- The points backend (FW-8288) is live: `src/services/points` talks to `/v1/lol-worlds/*` (register / me / leaderboard are JWT-authed; `deposit-rules` is public). There is **no separate activity wallet** — the entry scores on the user's own Polymarket account, funds move through the regular Polymarket deposit/withdraw flows, and scoring is decided server-side from fills/claims on activity markets (never pass `activity`/`activity_entry_id` to the polymarket trading endpoints; the backend rejects them). All wire decimals are 8-dp strings mapped in `mapProfileDto` / `mapLeaderboardItemDto`.
- Auth through `campaign.auth`: inside the Firefly apps the app's token via `GET_AUTHORIZATION` on every read (no cache, no rotation), otherwise `FireflyAuthClient` (`@dimensiondev/auth`) on the shared `firefly-state` localStorage session with JWT v3 rotation against the same backend; login goes through `@dimensiondev/iframe-bridge` when embedded. Queries holding the signed-in account's data live under `ACCOUNT_QUERY_KEY` (`src/configs/campaign.ts`), and `useAccountQuerySync` drops or refetches them on a logout or account switch.
- Tailwind v4 (CSS-first config in `src/app/globals.css`), like apps/hotpot.
- Dev on :3006 (`pnpm --filter @dimensiondev/firefly-lol-worlds-2026 dev`); ports 3000-3005 are taken by the other apps.
- Deploys from its own Vercel project (`firefly-lol-worlds-2026.firefly.social`), not the repo's main project.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
