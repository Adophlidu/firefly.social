---
name: implementing-figma-designs
description: Implements a Figma node, page or component in Firefly code, UI first with mock data, then i18n, then real data. Use when the user gives a Figma link or node and asks to build it.
---

# Implementing Figma Designs in Firefly

Translate a Figma design into Firefly code with high visual fidelity, on the right surface, following the repo conventions in `AGENTS.md`.

## Inputs

- A Figma URL or `fileKey` + `nodeId`.
- Optionally: the target surface, an existing component to extend, or a Jira issue for context.

## Three passes

Do these one at a time and land the UI before moving on. Doing all three at once blows up scope.

1. **UI pass** — structure and styling with mock data. Hardcode the text exactly as shown in Figma, create mock arrays/objects that match the design, match spacing, colors and typography. No i18n, no API calls, no hooks for fetching, no complex state.
2. **i18n pass** — replace user-visible strings with Lingui macros. See `docs/i18n.md`; note the list of directories Lingui scans, strings elsewhere are not extracted.
3. **Data pass** — replace mocks with real hooks / services / providers, respecting the layer hierarchy in `docs/architecture.md`. Apply React/Next.js performance best practices (parallel fetches, Suspense boundaries, memoized callbacks) here, not earlier.

## Choosing the surface

Pick the surface from where the design will ship. Details, import examples and inventory commands are in `references/surfaces.md`.

- Web page, feed, modal or profile UI → `apps/web` (Next.js 16): local components in `apps/web/src/components/`, modals in `apps/web/src/modals/`, Tailwind + `cn`.
- Wallet UI, including the perps screens (`apps/wallet/src/routes/perps.*.tsx`, `apps/wallet/src/components/Perps/`) → `apps/wallet` (TanStack Start + Vite): shadcn/ui primitives in `apps/wallet/src/components/ui/`, shared components from `@dimensiondev/ui`, Tailwind + `cn`, icons from `@dimensiondev/icons`.
- Chat, DM or the design catalog → `apps/chat`, `apps/dm`, `apps/ui`: the same Tailwind + `cn` stack as apps/web.
- A presentational, prop-driven component more than one app needs → `packages/ui` (`@dimensiondev/ui`), which every Tailwind app may import (`docs/adr/0004-shared-ui-component-package.md`, `docs/adr/0005-ui-package-layer-tier.md`).

Before adding a component to any app, look in `packages/ui/src/` first: reuse it if it exists, and if the new component is prop-driven with no store, auth or data-fetching inside, build it there instead of in the app.

## Steps

1. **Read the design.** Call the Figma MCP `get_design_context` tool with the `fileKey` and `nodeId`. The React + Tailwind snippet it returns is a visual reference, not final code. Use `get_screenshot` when you want the image without parsing the snippet.
2. **Inventory existing components** in `packages/ui/src/` and on the chosen surface before writing new ones; commands and the list of common building blocks are in `references/surfaces.md`. Reuse and extend what exists.
3. **Build the UI pass** on that surface. Follow the conventions in `AGENTS.md` (`#/` imports with `.js`, ESM shims, `cn`, `'use client'` placement, `memo()`). Co-locate mocks next to the component or in a `__mocks__/` folder while iterating; remove them in the data pass.
4. **Show the result and get the UI approved** before the i18n pass.
5. **i18n pass**, then **data pass**, each as its own change.
6. Run typecheck and lint on the app you touched; run the `commit` / `create-pr` skills when the user wants the work shipped.

## Hard rules

- Do not add a local `cn` wrapper or import `clsx` / `tailwind-merge`; every app styles with `cn` from `@dimensiondev/utils/cn`.
- Do not copy a component from one app into another; extract it to `packages/ui` or import the one that is already there.
- Components in `packages/ui` take their text through props or children; the package has no Lingui catalog of its own.

## References

- `references/surfaces.md` — surface comparison table, `packages/ui` rules, component inventory commands, shadcn and `@dimensiondev/ui` import examples, wallet styling notes.
- `references/pitfalls.md` — mistakes seen in past Figma implementations and how to avoid them.
