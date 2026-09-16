# apps/hotpot

Standalone promo microsite: the Web3 Hotpot Giveaway (Haidilao Singapore × Firefly), a single static page. The root `AGENTS.md` describes repo-wide conventions; this is the map.

- One route (`src/app/page.tsx`) composing `src/components/{Hero,Roadmap,Quests,WinnersList,VoucherWallet}.tsx`; `CountdownTimer` is the only client component. All copy is static/mock — no data fetching, no i18n (the page is Chinese/English mixed by design, matching its one-off marketing use, not routed through `[locale]`).
- Tailwind v4 (CSS-first config in `src/app/globals.css` via `@theme inline`), not the v3 setup the rest of the repo uses — this app has no shared design tokens or `@dimensiondev/ui` dependency, so there was nothing to keep in sync. Don't port it to v3 without a reason.
- Dev on :3004 (`pnpm --filter @dimensiondev/firefly-hotpot dev`) to avoid clashing with web/wallet/chat/dm.
- No relation to `apps/web/src/app/firefly-hotpot-iframe` (the same design ported directly into apps/web's Tailwind v3 + design-token setup) — that route and this app are independent copies; changing one doesn't update the other.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
