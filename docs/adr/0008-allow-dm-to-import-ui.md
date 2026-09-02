# Allow `apps/dm` to import `@dimensiondev/ui`

`apps/dm` is a new Vite + React + TanStack Router static SPA, iframe-embedded by `apps/web` at `/dm-iframe` (the same pattern as `apps/chat`'s `/chat-iframe` and `apps/wallet`'s `/wallet-iframe`). [[0005-ui-package-layer-tier]] and [[0007-allow-chat-to-import-ui]] enumerate the allowed consumers of `@dimensiondev/ui` as `apps/web`, `apps/ui`, and `apps/chat`; `apps/dm` did not exist when either was written.

**Decision**: `apps/dm` may import `@dimensiondev/ui`. It runs the same Tailwind v3 + React 19 stack as `apps/web` / `apps/ui` / `apps/chat`, so sharing presentational components does not mix runtimes. `apps/wallet` remains the sole excluded app (Tamagui / `@dimensiondev/rn-ui`).

This amends the consumer list in [[0005-ui-package-layer-tier]] and [[0007-allow-chat-to-import-ui]]. ESLint already permits it — `rules/eslint-package-layer-boundaries.mjs` blocks only `apps/wallet` via `walletUiBoundaryPatterns` — so the change is to that file's layer documentation plus this record. Being a Vite app rather than a Next app is irrelevant to the tier: the constraint is the CSS/runtime stack, not the bundler.

## Considered Options

- **Leave `apps/dm` off the list and inline copies of the components it needs.** Rejected for the same reason [[0007-allow-chat-to-import-ui]] rejected it for chat: the copies drift, and the scaffold already consumes `Loading` / `LoadingIcon` unchanged.
- **Add a second Layer 1.5 package for DM.** Rejected: [[0005-ui-package-layer-tier]] scoped that tier to exactly one package, and nothing about DM needs a different dependency shape.

## Consequences

- `rules/eslint-package-layer-boundaries.mjs`'s layer comment lists `apps/dm` alongside `web`, `ui`, and `chat` as a Layer 1.5 consumer, and in Layer 2.
- `apps/dm` carries an `@dimensiondev/ui` workspace dependency and configures `vite-plugin-svgr` with `include: '**/*.svg'` so package components importing `@dimensiondev/assets/*.svg` compile.
- `apps/dm/tailwind.config.cjs` scans `../../packages/ui/src/**` so the package's utility classes are emitted, and `vite.config.ts` dedupes `@lingui/core` / `@lingui/react` so a `<Trans>` inside the package reads the app's `I18nProvider` context.
