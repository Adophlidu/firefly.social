# Firefly Architecture & Layer Rules

Canonical reference for the import layer hierarchy. `AGENTS.md` only lists the rules; this file has the diagram, the violation examples and the fixes. The package layer map below is checked against `rules/eslint-package-layer-boundaries.mjs` by `node .github/scripts/validate-agent-config.mjs`, so update both together.

## Workspace Package Layers

```
Base (imports nothing from the workspace; every layer may import it):
  @dimensiondev/enums

Layer 0 (base only):
  @dimensiondev/utils
  @dimensiondev/types
  @dimensiondev/assets
  @dimensiondev/icons          — the Firefly icon set (React, no workspace imports); apps/ui › Iconography
  @dimensiondev/ai-client-tools
  @dimensiondev/design         — design tokens
  @dimensiondev/md5
  @dimensiondev/perps          — framework-agnostic perps logic shared by web and wallet
  @dimensiondev/renaiss        — framework-agnostic Renaiss cards logic shared by web and wallet
  @dimensiondev/short-link
  @dimensiondev/telemetry-dictionary — the telemetry event registry shared by the app contract tests

Layer 1 (base + Layer 0):
  @dimensiondev/ai-quota       — AI quota types, usage helpers, cached HTTP client (web + chat)
  @dimensiondev/constants
  @dimensiondev/envs           — per-app entries: envs/web, envs/wallet, envs/dm, envs/campaigns
  @dimensiondev/exception-tracker
  @dimensiondev/hooks
  @dimensiondev/i18n           — Lingui bootstrap (instances, activation, catalog loading)
  @dimensiondev/iframe-bridge
  @dimensiondev/markup         — content token model + parsers
  @dimensiondev/native-bridge
  @dimensiondev/orb-chat
  @dimensiondev/polymarket     — Polymarket API types + CLOB market WebSocket client (apps and workers)
  @dimensiondev/singleton-modal

Layer 1.5 (base + Layer 0 + 1; only apps and other Layer 1.5 packages may depend on them):
  @dimensiondev/ui             — Tailwind apps only; docs/adr/0004, 0005, 0007, 0008, 0009
  @dimensiondev/auth
  @dimensiondev/campaign     — runtime shared by the campaign pages (campaigns, cs2-major-2026)
  @dimensiondev/miniapps
  @dimensiondev/web3

Layer 2 (everything):
  apps/web, apps/wallet, apps/chat, apps/dm, apps/ui

Outside the map (no source, nothing imports it at runtime):
  @dimensiondev/config         — shared compiler options every app's tsconfig.json extends
```

**Rule**: a package never imports a sibling of its own layer (base excepted) or anything above it. Layer 1.5 packages may import each other; nothing in Layer 0 or Layer 1 may import them. The tier assignment for every package is recorded in `docs/adr/0010-assign-every-package-a-layer.md`.

```ts
// ❌ VIOLATION: @dimensiondev/hooks importing @dimensiondev/constants
import { foo } from '@dimensiondev/constants';

// ✅ FIX: Move shared logic to @dimensiondev/utils or @dimensiondev/types (Layer 0)
import { foo } from '@dimensiondev/utils/foo';
```

External `@dimensiondev/*` packages that are not in this workspace (`perps-core`, `perps-react`, `kline-core`, `kline-hyperliquid`) come from GitHub Packages and sit outside the layer map. `apps/web/tests/architecture/perpsDependencyBoundary.test.ts` pins their majors and forbids `react-native`, `tamagui` and `@dimensiondev/rn-ui` imports.

### Adding a package

1. Create `packages/<name>` with `"name": "@dimensiondev/<name>"`, `"type": "module"`, a `tsdown` build (copy `packages/constants` as the template), `src/`, and `test/` with a `vitest.config.ts` if it has logic worth testing.
2. Add it to the right `LAYER_*` array in `rules/eslint-package-layer-boundaries.mjs` and to the list above. A package that imports nothing but `enums` is Layer 0; one that only needs Layer 0 is Layer 1; one that needs Layer 1 is Layer 1.5. The validator fails if the two lists disagree.
3. CI builds every `packages/*` and `workers/*` workspace through turbo in `.github/scripts/setup.sh`; a new package with a `build` script is picked up automatically.
4. Publishable packages (`"private"` absent) are released by `publish-packages.yml` (manual dispatch) to GitHub Packages; the team's other repos consume them.

## In-App Layers (apps/web/src)

```
HIGH (can import anything below)
  app/               — Next.js pages, layouts, API routes
  components/        — React UI components
  modals/            — Modal components (use SingletonModal pattern)
        ↓
  hooks/             — React hooks (may read contexts/)
  contexts/          — React contexts; provided by components, read by hooks
        ↓
  services/          — Business logic
  providers/         — Multi-network providers (bsky, farcaster, lens, etc.)
        ↓
  store/             — Zustand stores
        ↓
  helpers/           — Pure utility functions
LOW (cannot import anything above)
```

ESLint fails on upward imports through `import/no-restricted-paths` (`rules/eslint-import-architecture-zones.mjs`, severity `error` since 2026-09-14). Two patterns keep code on the right side of the line: a React context that both components and hooks need lives in `contexts/` (outside the zones), and a hook that only serves one feature's UI lives next to it (`components/Compose/hooks/`, `components/RedPacket/hooks/`) instead of in the global `hooks/`. apps/wallet uses the same shape (`routes/` instead of `app/`, `queries/` for TanStack Query) without the ESLint zones.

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

## Other enforced boundaries

- **Env access** (`rules/eslint-envs-app-boundaries.mjs`): each app imports only its own `@dimensiondev/envs/<app>` entry. apps/dm has its own `import.meta.env`-based entry because the `web` entry reads `process.env` at module scope and throws in the browser.
- **Wallet stack laziness in apps/web** (`rules/eslint-wallet-stack-lazy-boundary.mjs`): the wagmi/AppKit stack (`configs/wagmiClient.ts`, `configs/appkit.ts`) is reached only through the `'use client'` funnel `configs/wagmiClientLoader.ts`. A raw `import('#/configs/wagmiClient.js')` from a module reachable by server components registers the whole stack as a client-reference entry and adds ~540 KB gzipped to every page.
- **Navigation** (`rules/eslint-next-navigation-boundary.mjs`): `useRouter` from `@bprogress/next` so programmatic navigation drives the progress bar; `usePathname` from `#/esm/navigation.js`, which strips the `/[locale]` prefix that statically prerendered pages carry during SSR so route matching agrees with the hydrated client; every other `next/navigation` export is imported directly.
- **In-app layers** (`import/no-restricted-paths`): see above; an `error`, not a warning.
- **Import paths** (`no-relative-import-paths`): `#/` alias with `.js` extension; `next/image`, `next/link`, `next/dynamic` through `#/esm/*`.

## Enforcing

`pnpm lint` runs all of the above. Custom rules live in `rules/`; each file's header comment explains the why. `pnpm test` additionally runs the architecture tests in `apps/web/tests/architecture/`.

## Provider Interface (`apps/web/src/providers/types/SocialMedia.ts`)

Parameter order for Provider methods: `(logicalParams..., indicator?, signal?)`.

1. Logical (domain) parameters first.
2. The optional `PageIndicator` for pagination after all logical parameters.
3. `AbortSignal`, if supported, last.

```typescript
// ✅ logical params → indicator
getNotifications(highSignalFilter?: boolean, indicator?: PageIndicator)
searchPosts(q: string, fullMatch?: boolean, indicator?: PageIndicator)

// ✅ logical params → indicator → signal
discoverPostsById(profileId: string, indicator?: PageIndicator, signal?: AbortSignal)

// ❌ indicator before logical params
getNotifications(indicator?: PageIndicator, highSignalFilter?: boolean)
```
