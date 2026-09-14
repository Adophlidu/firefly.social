# apps/dm

Direct messages. A browser-only Vite SPA on TanStack Router that apps/web embeds in an iframe (the messages page); it also runs standalone in degraded mode. The root `AGENTS.md` rules apply.

- Dev: `pnpm --filter @dimensiondev/firefly-dm dev` on :3003. The build runs `lingui:compile` first.
- No server runtime: nothing here may read `process.env`. Env comes only from `@dimensiondev/envs/dm`, the `import.meta.env`-based entry (ESLint enforced; the `web` entry throws in the browser).
- Every call into the host page goes through `src/bridge/host.ts`; components never touch `window.parent` directly, so the set of things DM asks of the host stays enumerable in one file. Change the contract together with the host side in apps/web.
- UI: Tailwind, `@dimensiondev/ui` (ADR 0008), `classNames` from `@dimensiondev/utils/classNames`. Layout: `components/`, `hooks/`, `lib/`.
- i18n: own `lingui.config.ts`, catalogs in `src/locales/` for en, es, ja, ko, zh-Hans, zh-Hant.
- Group chat is not in this app yet: `ChannelType = 'group'` is type-only, and the group-chat work sits in a separate PR blocked on a backend stack change. Don't build group features here without checking that PR first.
- No `'use client'`, no `next/*` imports.
