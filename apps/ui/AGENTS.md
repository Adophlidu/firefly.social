# apps/ui

The Firefly design catalog: a Next.js 16 site documenting breakpoints, colors, elevation, fonts, iconography and layering (`src/app/[category]`, `src/catalog`). It consumes `@dimensiondev/ui` and `@dimensiondev/design`; ADR 0006 explains why the old category URLs are kept alive client-side. English only (`src/locales/en`). Served at `firefly.social/ui` as a Vercel microfrontend (`apps/web/microfrontends.json`); `withMicrofrontends` sets the `vc-ap-*` asset prefix, so don't set `assetPrefix` by hand. Dev: `pnpm --filter @dimensiondev/firefly-ui dev -- -p 3004` (no fixed port in the script; the default :3000 collides with apps/web). No test script. The root `AGENTS.md` rules apply.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
