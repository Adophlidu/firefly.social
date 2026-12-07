# apps/web

The main site. The root `AGENTS.md` describes its conventions; this is the map.

- Next.js 16 App Router: pages under `src/app/[locale]/**`, route handlers under `src/app/api/**`, `src/proxy.ts` (the request proxy, Next 16's middleware), `src/instrumentation*.ts`. Dev on :3000 with Turbopack (`next dev` default port; apps/ui uses the same default, so don't run both without `-p`).
- `src/providers/<network>/` wraps each network (bsky, farcaster, lens, twitter, firefly, ...) behind the `Provider` interface in `providers/types/SocialMedia.ts`; a new capability is added to the interface and to every provider, not to one caller.
- `src/services/` business logic, `src/store/` Zustand stores, `src/helpers/` pure functions, `src/contexts/` React contexts shared by components and hooks, `src/modals/` SingletonModal components, `src/esm/` the Next shims, `src/configs/` wagmi/AppKit (lazy by ESLint rule; see `docs/architecture.md`), `src/libs/` shared infrastructure, `src/connectors/` wallet connectors.
- Tests mirror `src/` under `apps/web/tests/`; fixtures in `tests/fixtures/`; `tests/architecture/` guards dependency boundaries. One file: `pnpm --filter @dimensiondev/firefly-web exec vitest run tests/<path>`.
- i18n catalogs in `src/locales/<locale>/messages.po`; `pnpm --filter @dimensiondev/firefly-web lingui`.
- The wallet (`apps/wallet`) and DM (`apps/dm`) apps are embedded through iframes; the message contracts live in `@dimensiondev/iframe-bridge`. Change both sides together.

## Use standard components

Call sites use `@dimensiondev/ui` components and their variants/props only. No hardcoded appearance (`bg-*`/`text-*` colours, hex, ring/shadow, size/radius for look) and no private class helpers in this app; layout-only classes are fine. Fix wrong look or a11y in `packages/ui` or the design token, not at the call site. Missing UI: add it in `packages/ui` (export in `package.json`, check `.ts` vs `.tsx`), plus an `apps/ui` catalog entry, guidelines specimen and `component-guidelines.ts` mapping in the same PR. Rules: `/ui/guidelines/using-components`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
