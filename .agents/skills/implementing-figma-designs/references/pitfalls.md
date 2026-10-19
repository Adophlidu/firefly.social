# Pitfalls seen in Figma implementations

Companion to `implementing-figma-designs`. Each entry is a mistake that has shown up in review, with the fix.

- **Building a shared-looking component inside one app.** Check `packages/ui/src/` first; a prop-driven component with no store, auth or fetching belongs there, and the app imports it (`docs/adr/0004-shared-ui-component-package.md`). Copying a component between apps is how the wallet ended up with drifting duplicates.
- **Baking translated text into a `packages/ui` component.** The package has no Lingui catalog; take text through props or children and let the app wrap it in `<Trans>`.
- **Treating apps/wallet like a native app.** It is a TanStack Start + Vite web app with SSR: no iOS/Android build, no AsyncStorage. Use standard web storage and browser APIs.
- **Looking for the perps UI outside `apps/wallet`.** The perps screens are shadcn + `@dimensiondev/ui` in `apps/wallet/src/components/Perps/` and `apps/wallet/src/routes/perps.*.tsx`; only the framework-agnostic logic lives in `packages/perps` and the published `@dimensiondev/perps-*` / `kline-*` packages. Style them like any other wallet screen.
- **A local `cn` wrapper or `clsx`.** Every app, apps/wallet included, uses `cn` from `@dimensiondev/utils/cn`; `#/lib/utils.js` is gone. Its object form (`{ 'opacity-50': isLoading }`) is required for conditional classes -- a bare `isLoading && 'opacity-50'` does not type-check.
- **Icons from the wrong library.** Every app uses `@dimensiondev/icons` (browse them at `/ui/icons`); `@dimensiondev/assets` holds only brand marks and illustrations, and `npx shadcn add` output still imports `lucide-react` until you swap it.
- **Editing `apps/wallet/src/routeTree.gen.ts`.** It is generated from `src/routes/*.tsx`; add or rename the route file instead.
- **Wrong `<Trans>` import path.** Use `@lingui/react/macro` (JSX) or `@lingui/core/macro` (JS). `@lingui/macro` silently breaks extraction.
- **Strings in a directory Lingui does not scan.** See the scanned directory list in `docs/i18n.md`; strings elsewhere never reach the catalogs.
- **Class strings via template literals or `clsx`.** ESLint rejects them; use `cn(...)`.
- **Missing `.js` extension on `#/` imports, or relative `../` imports.** ESLint rejects both.
- **Adding `'use client'` to a page component that does not need it.** Pages stay server components unless they use hooks or event handlers. `'use client'` is Next.js-only and does not apply to apps/wallet or apps/dm.
- **`'use client'` not on the first line** of an apps/web client component (first line, blank line, then imports).
- **Doing UI, i18n and data in one pass.** Scope balloons and the work stalls; land the UI with mock data first.
- **Treating the Figma MCP snippet as final code.** The React + Tailwind snippet from `get_design_context` is a visual reference; rebuild it with the surface's own components and tokens.
