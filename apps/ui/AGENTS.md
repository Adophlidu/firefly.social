# apps/ui

The Firefly design catalog: a Next.js 16 site documenting breakpoints, colors, elevation, fonts, iconography and layering (`src/app/[category]`, `src/catalog`). It consumes `@dimensiondev/ui` and `@dimensiondev/design`; ADR 0006 explains why the old category URLs are kept alive client-side. English only (`src/locales/en`). Dev: `pnpm --filter @dimensiondev/firefly-ui dev -p 3004`, then open `localhost:3004/ui/...` (basePath `/ui`; no fixed port in the script and the default :3000 collides with apps/web; with `-- -p` pnpm passes the `--` through and `next dev` reads it as a project directory). No test script. The root `AGENTS.md` rules apply.

## Use standard components

This app is the source of truth for the configured look: `/ui` catalog and `/ui/guidelines` (start at `/ui/guidelines/using-components`). Call sites in product apps use `@dimensiondev/ui` variants/props only — no hardcoded appearance classes in `apps/*`. Fix look or a11y in the standard component or token. A new component needs a `packages/ui` export, a catalog entry under `src/catalog/entries/`, a guidelines specimen and a `src/catalog/component-guidelines.ts` mapping in the same PR.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
