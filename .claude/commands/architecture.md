# Firefly Architecture & Layer Rules

> **Authoritative source for layer rules.** CLAUDE.md only summarizes; this file is the canonical reference.

Detailed guide for the import layer hierarchy enforced by ESLint.

## Workspace Package Layers

```
Layer 0 (no @dimensiondev deps):
  @dimensiondev/utils
  @dimensiondev/types
  @dimensiondev/assets
  @dimensiondev/client-tools

Layer 1 (Layer 0 only):
  @dimensiondev/constants
  @dimensiondev/envs
  @dimensiondev/hooks
  @dimensiondev/singleton-modal
  @dimensiondev/web3
  @dimensiondev/web3-utils
  @dimensiondev/native-bridge
  @dimensiondev/iframe-bridge
  @dimensiondev/orb-chat
  @dimensiondev/markup  — content token model + parsers; see GH issue #10320

Layer 1.5 (Layer 0 + 1 only; only Tailwind/React apps may depend on it):
  @dimensiondev/ui — see docs/adr/0005-ui-package-layer-tier.md, docs/adr/0007-allow-chat-to-import-ui.md,
                     docs/adr/0008-allow-dm-to-import-ui.md and docs/adr/0009-allow-wallet-to-import-ui.md

Layer 2 (Layer 0 + 1 + 1.5 — every app may import @dimensiondev/ui):
  apps/web    — may import @dimensiondev/ui
  apps/ui     — may import @dimensiondev/ui
  apps/chat   — may import @dimensiondev/ui (same Tailwind stack as web)
  apps/dm     — may import @dimensiondev/ui (Vite SPA, same Tailwind stack)
  apps/wallet — may import @dimensiondev/ui (see docs/adr/0009-allow-wallet-to-import-ui.md)
```

**Rule**: Layer 1 packages must NOT import sibling Layer 1 packages. `@dimensiondev/ui` is the one exception to "must not import sibling/lower packages outside its own layer" — it may import both Layer 0 and Layer 1 packages, but nothing in Layer 0 or Layer 1 may import it back.

```ts
// ❌ VIOLATION: @dimensiondev/hooks importing @dimensiondev/web3
import { foo } from '@dimensiondev/web3';

// ✅ FIX: Move shared logic to @dimensiondev/utils (Layer 0)
import { foo } from '@dimensiondev/utils/foo';
```

## In-App Layers (apps/web/src)

```
HIGH (can import anything below)
  app/               — Next.js pages, layouts, API routes
  components/        — React UI components
  modals/            — Modal components (use SingletonModal pattern)
        ↓
  hooks/             — React hooks
        ↓
  services/          — Business logic
  providers/         — Multi-network providers (bsky, farcaster, lens, etc.)
        ↓
  store/             — Zustand stores
        ↓
  helpers/           — Pure utility functions
LOW (cannot import anything above)
```

## Common Violations & Fixes

**Store importing a hook:**

```ts
// ❌ VIOLATION: src/store/usePostStore.ts
import { useProfile } from '#/hooks/useProfile.js';

// ✅ FIX: Move the logic into a helper or call from a hook instead
// Store should only contain state and actions, not consume hooks
```

**Hook importing a component:**

```ts
// ❌ VIOLATION: src/hooks/useComposeModal.ts
import { ComposeModal } from '#/components/ComposeModal.js';

// ✅ FIX: Use the modal ref pattern instead
import { ComposeModalRef } from '#/modals/ComposeModal/refs.js';
// Then: ComposeModalRef.open({})
```

**Service importing a hook:**

```ts
// ❌ VIOLATION: src/services/FireflySession.ts
import { useCurrentProfile } from '#/hooks/useCurrentProfile.js';

// ✅ FIX: Pass data as parameters, or read from store directly
import { useCurrentProfileStore } from '#/store/useCurrentProfileStore.js';
const profile =
    useCurrentProfileStore.getState().currentProfile;
```

## Modal Pattern (avoids layer violations)

All modals use `SingletonModal` so any layer can open them without importing the component:

```ts
// src/modals/FooModal/refs.ts
import { SingletonModal } from '@dimensiondev/singleton-modal/SingletonModal';
export interface FooModalOpenProps {
    id: string;
}
export const FooModalRef = new SingletonModal<
    FooModalOpenProps,
    void
>();

// Open from anywhere (store, service, hook, component):
import { FooModalRef } from '#/modals/FooModal/refs.js';
FooModalRef.open({ id: 'xyz' });
```

## Import Rules (apps/web)

- ✅ Use `#/` alias with `.js` extension: `import { x } from '#/helpers/foo.js'`
- ❌ No relative paths: `import { x } from '../../helpers/foo'`
- ❌ No `next/image`, `next/link`, `next/dynamic` — use ESM shims in `#/esm/`
- ✅ `next/navigation.js` direct, EXCEPT `useRouter` → `@bprogress/next` (progress-bar-aware router; ESLint-enforced)

## Enforcing

Run `pnpm lint` — ESLint will report layer violations as errors.
Custom rules in `rules/eslint-import-architecture-zones.mjs` and `rules/eslint-package-layer-boundaries.mjs`.
