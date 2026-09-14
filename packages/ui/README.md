# @dimensiondev/ui

Live, importable UI components shared between `apps/web`, `apps/ui`, and `apps/chat`. Internal workspace package only — `private: true`, never published to the GitHub Packages registry.

- Each component is its own file in `src/`, imported as `@dimensiondev/ui/ComponentName` (no barrel export).
- Presentational only — no hooks into auth state, backend calls, routing, or Firefly-specific data models. Any component that needs that kind of coupling stays in the consuming app instead.
- Sits in its own layer tier between Layer 1 and Layer 2 of the workspace package hierarchy (may import Layer 0 + Layer 1 packages such as `@dimensiondev/hooks` and `@dimensiondev/assets`; only `apps/web`, `apps/ui`, and `apps/chat` may import it back). See `docs/adr/0005-ui-package-layer-tier.md` and `docs/adr/0007-allow-chat-to-import-ui.md`.
- No owned translated copy — text is always taken via props/children, since this package has no Lingui setup of its own.
- `apps/wallet` consumes it too since ADR 0009 (`docs/adr/0009-allow-wallet-to-import-ui.md`); components must not bake in Lingui `<Trans>` text that the wallet's catalogs do not carry.

Background: `docs/adr/0004-shared-ui-component-package.md`.
