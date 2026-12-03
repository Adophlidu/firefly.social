# @dimensiondev/ui

Live, importable UI components shared between `apps/web`, `apps/ui`, and `apps/chat`. Internal workspace package only — `private: true`, never published to the GitHub Packages registry.

- Each component is its own file in `src/`, imported as `@dimensiondev/ui/ComponentName` (no barrel export).
- Presentational only — no hooks into auth state, backend calls, routing, or Firefly-specific data models. Any component that needs that kind of coupling stays in the consuming app instead.
- Sits in its own layer tier between Layer 1 and Layer 2 of the workspace package hierarchy (may import Layer 0 + Layer 1 packages such as `@dimensiondev/hooks` and `@dimensiondev/assets`; only `apps/web`, `apps/ui`, and `apps/chat` may import it back). See `docs/adr/0005-ui-package-layer-tier.md` and `docs/adr/0007-allow-chat-to-import-ui.md`.
- No owned translated copy — text is always taken via props/children, since this package has no Lingui setup of its own.
- `apps/wallet` consumes it too since ADR 0009 (`docs/adr/0009-allow-wallet-to-import-ui.md`); components must not bake in Lingui `<Trans>` text that the wallet's catalogs do not carry.

## Authoring conventions

- `className` is merged last through `@dimensiondev/utils/cn`, which resolves Tailwind conflicts, so a caller's class wins over the built-in one in the same group (`rounded-xl` replaces `rounded-full`). Variant-prefixed built-ins (`dark:`, `data-[checked]:`, `hover:`) are separate groups and still apply.
- A component with named parts (`Alert` + `AlertTitle` / `AlertDescription` / `AlertAction`) sets `data-slot="<component>-<part>"` on each part. The parent styles its parts through the slot (`has-[>[data-slot=alert-action]]:…`, `[&>[data-slot=alert-title]]:…`) instead of extra props.
- When a look has to apply to an element the component does not render (a link styled as a button), export the classes as a builder rather than adding a polymorphic `as` prop (`inputFieldClassName`, `actionButtonClassName`). The builder must live in a module without `'use client'`, or server components cannot call it.
- Refs are a plain `ref` prop (React 19); do not use `forwardRef`.
- Variant tables are data. Use the in-repo `cva` helper (`#/cva.js`) — a small `class-variance-authority`-style mapper — so size, tone, and variant classes live in records instead of nested `cn({ '…': size === 'md' })` objects. `Badge`, `Switch`, and `actionButtonClassName` show the pattern. Pass `null` for a variant key to skip it (including the default), for example when a team `color` replaces the tone classes. Conditions outside the map must use a ternary with `undefined`; this package's `cn()` does not accept `false`.
- Shared prop vocabulary: sizes are `sm | md | lg`. Status components (`Badge`, `Alert`, `ActionButton`) say `danger` / `warn`, after the color tokens; snackbars say `error` / `warning`, matching the iframe-bridge `ENQUEUE_MESSAGE` contract and the apps/web enqueue helpers (`/ui/feedback/snackbar#guidelines`).

Background: `docs/adr/0004-shared-ui-component-package.md`.
