# apps/lol-worlds-2026

Standalone campaign microsite for the LoL Worlds 2026 points contest (FW-8287). The root `AGENTS.md` describes repo-wide conventions; this is the map.

- Single route: `src/app/page.tsx` → `LolWorldsPage` (Hero / My Dashboard / Prize Matrix / Active Markets / Leaderboard / signup modal). Everything renders client-side; `src/app/layout.tsx` only wires providers.
- Served under `basePath: /lol-worlds-iframe` (next.config.ts). apps/web embeds it at `firefly.social/event/lol-worlds` through `RoutedActivityIframeModal` + the `lol-worlds-2026.firefly.social` rewrite in `apps/web/.next-config/rewrite.config.json`; for embedded local QA the git-ignored `rewrite.config.dev.json` points the same path at `localhost:3006`.
- i18n is **next-intl**, not Lingui — `docs/i18n.md` does not apply here. Locale comes from the `NEXT_LOCALE` cookie / `Accept-Language` via `src/middleware.ts` and `src/i18n/`, messages live in `src/messages/*.json`, `LanguageSync` follows the host app's language through the iframe bridge. Do not "migrate" strings to `<Trans>` in this app.
- Env is read through `@dimensiondev/envs/lol-worlds-2026` (`NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_VERCEL_ENV`, `NEXT_PUBLIC_POINTS_MOCK`, `NEXT_PUBLIC_MARKETS_MOCK`, `NEXT_PUBLIC_TELEMETRY`, `NEXT_PUBLIC_GA_ID`). Raw values only — the API URL prod/dev derivation stays in `src/constants/index.ts`.
- The points backend (FW-8288) is not started: `src/services/points` serves deterministic mocks while `NEXT_PUBLIC_POINTS_MOCK` is on (`"1"`, or any non-production default when unset), same for `NEXT_PUBLIC_MARKETS_MOCK` in `src/services/markets/sportsList.ts`. `mapProfileDto` / `mapRankItemDto` are the single place to align once real endpoints ship.
- Auth/session goes through `@dimensiondev/iframe-bridge` when embedded, `@dimensiondev/native-bridge` inside the Firefly native apps, web fallback otherwise (`src/helpers/getFireflyToken.ts`).
- Tailwind v4 (CSS-first config in `src/app/globals.css`), like apps/hotpot.
- Dev on :3006 (`pnpm --filter @dimensiondev/firefly-lol-worlds-2026 dev`); ports 3000-3005 are taken by the other apps.
- Deploys from its own Vercel project (`lol-worlds-2026.firefly.social`), not the repo's main project.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
