# Allow `apps/chat` to import `@dimensiondev/ui`

[[0005-ui-package-layer-tier]] limited `@dimensiondev/ui` consumers to `apps/web` and `apps/ui`. `apps/chat` was left out because it launched as a standalone iframe app and inlined copies of `Tooltip`, `LoadingIcon`, and `NoResultsFallback` rather than taking on the package.

**Decision**: `apps/chat` may import `@dimensiondev/ui`. It uses the same Tailwind + Headless UI + Tippy stack as `apps/web` / `apps/ui`, so sharing presentational components does not mix runtimes. `apps/wallet` remains forbidden (Tamagui / `@dimensiondev/rn-ui`).

This amends the consumer list in [[0005-ui-package-layer-tier]] and `architecture.md`. ESLint already allowed the import (only `apps/wallet` is blocked via `walletUiBoundaryPatterns`); the gap was documentation plus chat lacking SVGR for `@dimensiondev/assets` SVGs used by the package.

## Considered Options

- **Keep chat on inlined copies.** Rejected: the copies already comment that they exist only to avoid the package surface, and they have started to drift (Tooltip default placement `top` vs `right`, no `withDelay`, inlined ghost/loading SVGs instead of `@dimensiondev/assets`).
- **Extract a thinner `@dimensiondev/ui-chat` package.** Rejected: no second Layer 1.5 package — [[0005-ui-package-layer-tier]] scoped that tier to exactly one package.

## Consequences

- `architecture.md` Layer 2 lists `apps/chat` next to `apps/web` and `apps/ui` as a `@dimensiondev/ui` consumer.
- `apps/chat` gains an `@dimensiondev/ui` workspace dependency and SVGR (Turbopack) so package components that import `@dimensiondev/assets/*.svg` compile.
- Inlined `Tooltip`, `LoadingIcon`, and `NoResultsFallback` in `apps/chat` are deleted; call sites import the package. ChatSession tooltips that relied on the local `placement="top"` default pass `placement="top"` explicitly, because the shared Tooltip defaults to `right`.

## Amendment — `apps/dm`

Superseded in scope by [[0008-allow-dm-to-import-ui]]: `apps/dm` (Vite + TanStack Router SPA, iframe-embedded at `/dm-iframe`) joins `apps/web`, `apps/ui`, and `apps/chat` as an allowed consumer. The allowed-consumer test is the Tailwind/React runtime, not the bundler; `apps/wallet` stays excluded.
