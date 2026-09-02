# New layer tier for `@dimensiondev/ui`, between Layer 1 and Layer 2

`architecture.md`'s ESLint-enforced hierarchy currently has Layer 1 packages (`hooks`, `web3`, `constants`, etc.) forbidden from importing each other, so that no accidental dependency tangle forms between sibling packages that all sit at the same level. `@dimensiondev/ui` ([[0004-shared-ui-component-package]]) needs to depend on `@dimensiondev/hooks` (e.g. `useDetectOverflow` for a `Tooltip`-style component) and `@dimensiondev/assets` for icons — both Layer 0/1 packages — which the existing sibling-import restriction would forbid if `@dimensiondev/ui` were classified as Layer 1 itself.

**Decision**: add a new tier sitting between Layer 1 and Layer 2, occupied solely by `@dimensiondev/ui`, permitted to depend on both Layer 0 and Layer 1 packages. Nothing may depend on `@dimensiondev/ui` except Layer 2 apps that share its Tailwind runtime: `apps/web`, `apps/ui`, and `apps/chat` (the last added in [[0007-allow-chat-to-import-ui]]). `apps/wallet` never imports it (Tamagui / `@dimensiondev/rn-ui`). This requires updating `architecture.md`'s layer table and the custom ESLint rules (`rules/eslint-import-architecture-zones.mjs`, `rules/eslint-package-layer-boundaries.mjs`) to encode the new tier explicitly, rather than folding `@dimensiondev/ui` into the existing Layer 1 list.

## Considered Options

- **Classify `@dimensiondev/ui` as ordinary Layer 1**, same restriction as `hooks`/`web3` (Layer 0 only, no sibling Layer 1 imports). Rejected: this would forbid `@dimensiondev/ui` from importing `@dimensiondev/hooks`, forcing every component that needs a shared hook to either duplicate that logic inline or get excluded from extraction as "requires decoupling" — defeating a meaningful slice of the extraction effort ([[0004-shared-ui-component-package]]'s skip-don't-refactor rule) for a layering technicality rather than a real coupling problem.

## Consequences

- `architecture.md` — the authoritative, ESLint-enforced source for this hierarchy — gains a fourth tier; anyone reading it needs to understand `@dimensiondev/ui` sits above Layer 1 but below `apps/*`, not inside Layer 1 proper.
- The new tier is scoped to exactly one package. If a second package ever needs the same Layer-0-plus-1 dependency shape, this ADR's reasoning should be revisited rather than silently adding more packages to the same tier.

## Amendment — consumer list

The Layer 2 consumer list above is amended by [[0007-allow-chat-to-import-ui]] (`apps/chat`) and [[0008-allow-dm-to-import-ui]] (`apps/dm`). The current allowed consumers are `apps/web`, `apps/ui`, `apps/chat`, and `apps/dm`; `apps/wallet` remains excluded.
