# apps/about

The static marketing site served at `firefly.social/about`: landing page with the animated phone demo (`src/components/PhonePreview`, fixtures in `src/fixtures/phonePreview`). `/claim` is kept for old Firefly Pass links and only says the app is open to everyone; the mint flow, its API routes and env vars are gone. Migrated from the standalone `DimensionDev/firefly-social-about` repo. The root `AGENTS.md` rules apply.

- `basePath: '/about'`. Deployed as the `firefly-social-about` Vercel project (production branch `released`); apps/web rewrites `/about` to its `main` branch domain on staging and canary and to its production domain on production (`apps/web/.next-config/rewrite.config.json`). It is not a Vercel microfrontend: the group was dropped for cost.
- Styled with Panda CSS + the Park UI preset, not Tailwind. `pnpm --filter @dimensiondev/firefly-about codegen` generates `src/styled-system` (gitignored); `dev`, `build` and `typecheck` run it first, and CI runs it in `.github/scripts/setup.sh`. Import it as `#/styled-system/jsx/index.js` (the `importMap` in `panda.config.ts`). Codegen also writes an empty `src/styled-system/package.json` so TypeScript reads Panda's extensionless declarations as CommonJS under NodeNext; `src/types/jsx.d.ts` restores the global `JSX` namespace Panda's types expect under React 19.
- No env vars, API routes or wallet code.
- Dev on :3005 (`pnpm --filter @dimensiondev/firefly-about dev`), then open `localhost:3005/about`.
- English only; no Lingui catalogs yet.
