# packages/

27 `@dimensiondev/*` workspace packages in a layer hierarchy enforced by ESLint. `docs/architecture.md` has the layer map, the rule and the steps for adding a package; the root `AGENTS.md` rules apply.

- Build: `tsdown` per package (`pnpm --filter @dimensiondev/<name> build`), all at once with `pnpm packages:build`; each `tsdown.config.ts` spreads the shared options in `packages/tsdown.base.ts` and sets only its `entry` and `deps`; `assets`, `ai-client-tools`, `design` and `i18n` ship source and have no build step. Package `exports` point at `dist/`, so workers and anything outside Vite/Next need the built output.
- Tests: `packages/<name>/test/` with a local `vitest.config.ts` (exception-tracker, i18n, markup, orb-chat, polymarket, singleton-modal, ui, utils, web3 today; `auth` keeps its test next to the source); `pnpm --filter @dimensiondev/<name> test`.
- Imports inside a package use `#/` like the apps. A package never imports from `apps/*` or `workers/*`.
- `enums` is the base tier everyone imports; Layer 0 packages import only `enums`; Layer 1 packages import base + Layer 0; Layer 1.5 (`ui`, `auth`, `miniapps`, `web3`) may import everything below and each other, and only apps and other Layer 1.5 packages depend on them. `ui` is the only package with Tailwind components, and only the Tailwind apps import it (ADR 0005, 0010). `icons` (Layer 0) holds the Firefly icon set as plain React SVG components; it is generated from `packages/icons/svg/`, see its README.
- `packages/ui` is the home for components shared by more than one app (ADR 0004): extract there instead of copying between apps, and keep it free of app-specific state and routing.
- `packages/envs` exposes one entry per app (`web`, `wallet`, `dm`, `hotpot`, `lol-worlds-2026`, `cs2-major-2026`); add a variable to the app's schema there instead of reading `process.env` in app code.
- Publishing: packages without `"private": true` go to GitHub Packages through `publish-packages.yml` (manual dispatch; it bumps every package's version with `.github/scripts/bump-packages-version.mjs`). Don't hand-edit versions in a feature PR.
