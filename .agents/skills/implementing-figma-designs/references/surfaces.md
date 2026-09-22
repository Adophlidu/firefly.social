# Surfaces: where a Figma design lands in Firefly

Companion to `implementing-figma-designs`. Repo-wide conventions (imports, ESM shims, `classNames`, `'use client'`, `memo()`) are in `AGENTS.md` and are not repeated here; the layer position of each package is in `docs/architecture.md`.

## Comparison

| Surface                                    | When                                                                   | What you import                                                                                                                          | Styling                                                             |
| ------------------------------------------ | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `apps/web` (Next.js 16 App Router)         | Social pages, feeds, modals, profiles                                  | `@dimensiondev/ui/*`, local components in `apps/web/src/components/`, modals in `apps/web/src/modals/`                                   | Tailwind + `classNames` from `@dimensiondev/utils/classNames`       |
| `apps/wallet` (TanStack Start + Vite 7)    | Wallet, send/receive, deposits, transaction flows, perps screens       | `@dimensiondev/ui/*`, shadcn/ui primitives in `apps/wallet/src/components/ui/` (Radix), feature composites in `apps/wallet/src/components/` | Tailwind + `classNames` from `@dimensiondev/utils/classNames`; `lucide-react` icons |
| `apps/chat` (Next.js)                      | The chat app (`src/app/[sessionId]`), built on `@dimensiondev/orb-chat` | `@dimensiondev/ui/*`, local components                                                                                                   | Tailwind + `classNames`                                             |
| `apps/dm` (Vite SPA, TanStack Router)      | Direct messages, rendered inside the host page through an iframe bridge | `@dimensiondev/ui/*`, local components; talks to the host via `src/bridge/host.ts`                                                       | Tailwind + `classNames`                                             |
| `apps/ui` (Next.js catalog)                | The design-catalog site (`src/app/[category]`); renders live `@dimensiondev/ui` imports | `@dimensiondev/ui/*`                                                                                                                     | Tailwind + `classNames`                                             |
| `packages/ui` (`@dimensiondev/ui`, Layer 1.5) | Presentational, prop-driven components shared by the apps above       | `@dimensiondev/hooks`, `@dimensiondev/assets`, Layer 0 packages                                                                          | Tailwind + `classNames`; no Lingui catalog, text comes through props |

Every app is web. `apps/wallet` is a Vite + nitro app with SSR, not a native build: standard browser APIs and web storage apply.

Decision guide:

- Web page or social feature → `apps/web`.
- Wallet UI, including anything under `apps/wallet/src/routes/perps.*.tsx` or `apps/wallet/src/components/Perps/` → `apps/wallet`. Perps logic that has no UI lives in `packages/perps` (`@dimensiondev/perps`, Layer 0) or the published `@dimensiondev/perps-*` / `@dimensiondev/kline-*` packages; the screens themselves are shadcn + `@dimensiondev/ui`.
- Chat, DM or catalog → that app.
- A component that is prop-driven, has no store / auth / data fetching inside, and is (or will be) used by more than one app → `packages/ui`.

## `packages/ui` first

`docs/adr/0004-shared-ui-component-package.md` makes `@dimensiondev/ui` the canonical home for shared components; `docs/adr/0005-ui-package-layer-tier.md` and the ADRs 0007–0009 allow `apps/web`, `apps/ui`, `apps/chat`, `apps/dm` and `apps/wallet` to import it. Before adding a component to an app:

```bash
ls packages/ui/src/ | grep -i <NAME>                                   # does it already exist?
grep -rln "from '@dimensiondev/ui/<Component>" apps/ packages/          # who uses it, to learn the API
```

- Exists → import it: `import { ClickableButton } from '@dimensiondev/ui/ClickableButton';` (one file per export; CSS side files are exported by path, e.g. `@dimensiondev/ui/Tooltip.css`).
- Doesn't exist and the design is a reusable atom or composite with no business logic → build it in `packages/ui/src/<Name>.tsx`. Text through props or children (the package has no Lingui config), icons through `@dimensiondev/assets`, `classNames` for classes.
- Doesn't exist but needs a hook into a store, auth or a provider → build it in the app; if the presentational part is separable, split that part into `packages/ui` and keep the wiring in the app.
- The package is private and workspace-only; nothing in Layer 0 or Layer 1 may import it.

## Inventory commands

### apps/web

```bash
ls apps/web/src/components/ | grep -i <NAME>          # components by name
ls apps/web/src/modals/ | grep -i <NAME>              # modals by name
grep -rln "from '#/components/<Component>" apps/web/src/   # usages, to learn a component's API
```

Common reusable building blocks, most of them now in `packages/ui/src/`: `Avatar`, `ClickableArea`, `ClickableButton`, `ActionButton`, `CopyTextButton`, `ConditionalLink`, `ChainIcon`, `Tooltip`, `Tabs`, `Modal`. Feature-area composites stay in `apps/web/src/components/` (`Compose/`, `Comments/`, `Article/`, `Channel/`, `ActivityCell/`).

Modals in `apps/web/src/modals/` use the SingletonModal pattern and are opened from any layer via `ModalRef.open({})` (see `docs/architecture.md`).

Tailwind classes map to the tokens in the project's Tailwind config; prefer spacing/color/radius classes (`px-4`, `bg-bg-primary`, `rounded-xl`) over inline styles.

### apps/wallet (shadcn / Radix / Tailwind)

```bash
ls apps/wallet/src/components/ui/                     # shadcn primitives: dialog, drawer, select
ls apps/wallet/src/components/ | grep -i <NAME>       # feature composites (Perps/, Deposit/, SendTransactionModal/, ...)
ls apps/wallet/src/modals/                            # modal registry
ls apps/wallet/src/routes/                            # file routes; routeTree.gen.ts is generated, don't edit it
```

Imports:

```tsx
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { TabBar, TabBarItem, TabBarList } from '@dimensiondev/ui/TabBar';
import { classNames } from '@dimensiondev/utils/classNames';
import { ArrowRight } from 'lucide-react';

import { Button } from '#/components/Button.js';
import { Dialog, DialogContent, DialogTitle } from '#/components/ui/dialog.js';

<Button variant="default" className={classNames('w-full', { 'opacity-50': isLoading })}>
    Submit
</Button>;
```

Notes:

- shadcn's `components.json` is at `apps/wallet/components.json` (style `new-york`, neutral base, lucide icons). New primitives come from `npx shadcn add <component>` and land in `src/components/ui/`.
- `classNames` from `@dimensiondev/utils/classNames` is the class helper here as in every other app; there is no local `cn`. Conditional classes take its object form (`{ 'opacity-50': isLoading }`), not `isLoading && 'opacity-50'`.
- Tailwind tokens follow `apps/wallet/tailwind.config.cjs` (neutral base, CSS variables, shared `@dimensiondev/design` colors). Use semantic tokens (`bg-background`, `text-foreground`, `border`) rather than raw colors.
- State is jotai + TanStack Query; chains through wagmi/viem and `@solana/kit`; env values only via `@dimensiondev/envs/wallet`.
- The `tailwindcss-safe-area` plugin provides `pt-safe`, `pb-safe-bottom` and similar classes for notched displays in PWA mode.
- `'use client'` is a Next.js concept and does not apply in apps/wallet.
- Some `packages/ui` components carry `<Trans>` text of their own; those are off limits to wallet until its Lingui config scans the package (`docs/adr/0009-allow-wallet-to-import-ui.md`). Wallet keeps a local copy in that case.

### apps/chat, apps/dm, apps/ui

Short rows: same conventions as apps/web (`classNames`, `#/` imports, Lingui through each app's own `lingui.config`). `apps/dm` is browser-only (no server runtime, `@dimensiondev/envs/dm` only); `apps/ui` is the live catalog for `packages/ui`, so a new shared component usually gets a catalog page there in the same PR.
