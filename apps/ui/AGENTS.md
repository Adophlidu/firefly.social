# apps/ui

The Firefly design catalog: a Next.js 16 site documenting breakpoints, colors, elevation, fonts, iconography and layering (`src/app/[category]`, `src/catalog`). It consumes `@dimensiondev/ui` and `@dimensiondev/design`; ADR 0006 explains why the old category URLs are kept alive client-side. English only (`src/locales/en`). Dev: `pnpm --filter @dimensiondev/firefly-ui dev -p 3004`, then open `localhost:3004/ui/...` (basePath `/ui`; no fixed port in the script and the default :3000 collides with apps/web; with `-- -p` pnpm passes the `--` through and `next dev` reads it as a project directory). No test script. The root `AGENTS.md` rules apply.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
