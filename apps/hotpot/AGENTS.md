# apps/hotpot

Standalone promo microsite: the Web3 Hotpot Giveaway (Haidilao Singapore × Firefly), a single static page. The root `AGENTS.md` describes repo-wide conventions; this is the map.

- One route (`src/app/page.tsx`) composing `src/components/{Hero,Roadmap,Quests,WinnersList,VoucherRedeemDialog}.tsx`. Data comes from `api-dev.firefly.land` via `src/lib/api.ts` (`/v1/t2049-hotpot*`, `/v1/task` with `activity_name=t2049_hotpot_2026`); switch to `FIREFLY_ROOT_URL` once prod is provisioned. Auth is the shared `firefly-state` session through `@dimensiondev/auth` (same origin under `/firefly-hotpot-iframe`). Unauthenticated visitors still get activity info + winners; register / quests / voucher need a token. Staff redeem H5 (`/haidilaoredeem`) is out of this app.
- Lingui i18n (`en`/`es`/`ko`/`ja`/`zh-Hans`/`zh-Hant`, per `docs/i18n.md`), but not routed through `[locale]` like apps/web — this is a single static page, not a per-app route tree. Locale is resolved client-side only: `LinguiClientProvider` renders the static English default (so the route stays statically generated — see the comment in `layout.tsx` on why it deliberately doesn't read `Accept-Language`), then applies a stored cookie (`hotpot-locale`) or the browser's language right after mount via `LanguageSwitcher`. Every component that renders translated text (`Hero`, `Roadmap`, `Quests`, `WinnersList`, `VoucherRedeemDialog`, `CountdownTimer`) is a client component for this reason — `<Trans>`/`useLingui()` need either a client I18nContext or RSC i18n setup we don't have, so plain Server Components can't use them.
- Tailwind v4 (CSS-first config in `src/app/globals.css` via `@theme inline`), not the v3 setup the rest of the repo uses — this app has no shared design tokens or `@dimensiondev/ui` dependency, so there was nothing to keep in sync. Don't port it to v3 without a reason.
- Dev on :3004 (`pnpm --filter @dimensiondev/firefly-hotpot dev`) to avoid clashing with web/wallet/chat/dm.
- No relation to `apps/web/src/app/firefly-hotpot-iframe` (the same design ported directly into apps/web's Tailwind v3 + design-token setup) — that route and this app are independent copies; changing one doesn't update the other.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
