# apps/hotpot

Standalone promo microsite: the Web3 Hotpot Giveaway (Haidilao Singapore × Firefly). The root `AGENTS.md` describes repo-wide conventions; this is the map.

- Routes: landing `src/app/page.tsx` (Hero / Roadmap / Quests / Winners / voucher dialog) and staff redeem `src/app/haidilaoredeem/page.tsx` (in-page camera QR scan; optional `?code=`). Legacy `/haidilaoredeem/:code` redirects to `?code=`. Same-origin on firefly.social via rewrites: `/firefly-hotpot-iframe` and `/haidilaoredeem` (see `apps/web/.next-config/rewrite.config.json`). User voucher QR encodes only `voucher.code` — never `/haidilaoredeem` (staff-only path).
- Data from `api-dev.firefly.land` via `src/lib/api.ts` (`/v1/t2049-hotpot*`, `/v1/task` with `activity_name=t2049_hotpot_2026`); switch to `FIREFLY_ROOT_URL` once prod is provisioned. Auth is the shared `firefly-state` session through `@dimensiondev/auth`. Unauthenticated visitors still get activity info + winners; register / quests / voucher need a token. Staff redeem is public (`GET/POST …/redeem`).
- Status rules (FW-8193): hide Quests when the activity has ended; Roadmap only highlights Step 4 for winners after end; quest rows are Complete it / COMPLETED (plus Sign in to X → when X is unbound or the host has no X session: the app's `isPlatformLogin`, or the web host's `IS_TWITTER_LOGGED_IN` when embedded; a host that does not answer never gates); header Verify Now only at 3/3 claimed. Share goes through iframe-bridge `COMPOSE` (quote + tweet id, `awaitResponse`); follow through `FOLLOW_TWITTER`; `submit_entry` reposts the backend-configured tweet through `REPOST_TWITTER`. Claim / refresh only after the bridge confirms success. Repost requires a valid backend tweet id and the Firefly host; missing ids never fall back to the test tweet. Only Share retains test status `2080107282986406354` as a fallback.
- Firefly app WebView (Android / iOS): the page is top-level there, so `src/lib/login.ts` picks iframe-bridge when embedded, else `@dimensiondev/native-bridge`, else a web fallback. The token comes from the app (`FireflyAuthClient` mode `auto`); X sign-in state is `isPlatformLogin`, sign-in is `login`, Follow is `followTwitterUser` with the numeric X id (`FollowCondition.profileId`). The app has no repost/quote method, so Share opens the native `compose` and Repost opens the post via `openUrl`, and both count as done once handed off (the backend accepts a claim for these two without evidence, and its `follow_users` check does not reliably reject a missing follow yet, so no quest is verified end to end). Native host code lives in the Mask-X-Android / Mask-X-iOS repos (`EventWebViewJsRepository.kt`, `JavaScriptWKWebView.swift`).
- Lingui i18n (`en`/`es`/`ko`/`ja`/`zh-Hans`/`zh-Hant`, per `docs/i18n.md`), but not routed through `[locale]` like apps/web — locale is resolved client-side only via `LinguiClientProvider` + `LanguageSwitcher`. Components that render translated text are client components.
- Tailwind v4 (CSS-first config in `src/app/globals.css` via `@theme inline`), not the v3 setup the rest of the repo uses.
- Dev on :3004 (`pnpm --filter @dimensiondev/firefly-hotpot dev`) to avoid clashing with web/wallet/chat/dm.
- No relation to `apps/web/src/app/firefly-hotpot-iframe` — that route and this app are independent copies.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
