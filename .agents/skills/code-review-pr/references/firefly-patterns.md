# Firefly-Specific Patterns

Patterns enforced by Firefly's ESLint config, code review conventions, and `AGENTS.md`.

## 1. Layer Hierarchy

The layer map, the in-app zones and the common violations with fixes are in `docs/architecture.md`; `scripts/check-diff.sh` flags cross-package and in-app violations in the diff. Both rules are ESLint errors (ADR 0010; `import/no-restricted-paths` since 2026-09-14). Review flags beyond what the script catches:

- A new `@dimensiondev/*` package that is not in `rules/eslint-package-layer-boundaries.mjs` (the validator fails, but check the tier chosen makes sense).
- A React context added under `components/` and read from a hook: it belongs in `apps/web/src/contexts/`.
- A hook that only serves one feature's UI added to the global `hooks/`: it belongs in `components/<Feature>/hooks/`.

## 2. Modal Pattern (SingletonModal)

All modals use `SingletonModal` so any layer can open them without importing the component:

```typescript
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

The modal itself renders the shared shell: `<Modal title={...} enableClose>` (or `enableBack`), styled through `className` / `panelClassName` / `titleClassName`, with header actions in `titleActions`. When the title is decided inside the modal (a memory router), the view renders `ModalTitle`. A hand-rolled title row in a child component is not caught by `modal-shell/no-hand-rolled-header`, so flag it in review. Rules: `apps/ui/src/app/guidelines/modal`.

## 3. Import Rules

| Rule                                           | Bad                                             | Good                                                |
| ---------------------------------------------- | ----------------------------------------------- | --------------------------------------------------- |
| Use `#/` alias, never relative `../`           | `import { x } from '../../helpers/foo'`         | `import { x } from '#/helpers/foo.js'`              |
| Always include `.js` extension on `#/` imports | `import { x } from '#/helpers/foo'`             | `import { x } from '#/helpers/foo.js'`              |
| Never import `next/image` directly             | `import Image from 'next/image'`                | `import Image from '#/esm/Image.js'`                |
| Never import `next/link` directly              | `import Link from 'next/link'`                  | `import Link from '#/esm/Link.js'`                  |
| `useRouter` only from `@bprogress/next`        | `import { useRouter } from 'next/navigation'`   | `import { useRouter } from '@bprogress/next'`       |
| `usePathname` only from `#/esm/navigation.js`  | `import { usePathname } from 'next/navigation'` | `import { usePathname } from '#/esm/navigation.js'` |
| Other `next/navigation` exports go direct      | `import { notFound } from 'next/navigation'`    | `import { notFound } from 'next/navigation.js'`     |
| Never import `next/dynamic` directly           | `import dynamic from 'next/dynamic'`            | `import dynamic from '#/esm/dynamic.js'`            |

Type-only imports from `next/image.js` or `next/link.js` (`import type { LinkProps } ...`) are fine; the shims exist for the runtime exports.

## 4. Class Names

```typescript
// Forbidden
import clsx from 'clsx';
className={clsx('foo', isActive && 'active')};

// Forbidden: template literal
className={`foo ${isActive ? 'active' : ''}`};

// Required
import { cn } from '@dimensiondev/utils/cn';
className={cn('foo', { active: isActive })};
```

This is the rule in every app, apps/wallet included. `cn` accepts strings and `Record<string, boolean>`, so a boolean condition goes in the object form (`{ active: isActive }`).

## 5. Components

### `'use client'` placement

For client components in `app/`:

```typescript
'use client';                              // FIRST line

import { useState } from 'react';          // blank line, then imports
import { Foo } from '#/components/Foo.js';

export const MyComponent = memo(function MyComponent() { ... });
```

- Never add `'use client'` to a server component that doesn't need it.
- Never add `'use client'` after a comment or import — the directive must be the first line.

### `memo()` wrapping

Wrap non-trivial components with `memo()` using the named-function form so the displayName is preserved:

```typescript
export const Foo = memo(function Foo(props: FooProps) {
    // ...
});
```

## 6. i18n (Lingui)

See `docs/i18n.md` for the full workflow. Quick rules:

- Never hardcode user-visible strings.
- JSX: `<Trans>text</Trans>` from `@lingui/react/macro`.
- JS: `` t`text` `` from `@lingui/core/macro`.
- Never import from `@lingui/macro` (wrong package for this project).
- Never manually edit any `messages.ts` — it's auto-generated by `lingui compile` from the `.po` catalogs. Non-English `.po` files are edited directly for translations.
- Never leave a new `msgid` untranslated in any locale's `.po` file — every new string added to the English catalog must be AI-translated into all other locales in the same PR. There is no fallback locale configured, so a missing `msgstr` renders as the raw message-hash id at runtime, not the English text.

```typescript
// JSX
import { Trans } from '@lingui/react/macro';
<Trans>Sign in</Trans>

// JS
import { t } from '@lingui/core/macro';
const label = t`Failed to load posts`;

// With variables
<Trans>Welcome back, {profile.name}</Trans>
```

Strings in files outside the Lingui scope of the app (listed per app in `docs/i18n.md`) will NOT be extracted. If you need to translate a string in another directory, move it into one of those.

## 7. UI stacks

Every surface is a plain React web app. There is no React Native, `react-native-web`, Tamagui or `@dimensiondev/rn-ui` anywhere in the repo; `apps/web/tests/architecture/perpsDependencyBoundary.test.ts` fails if such an import appears.

| Surface       | Framework                                                | Styling and components                                                                                                                                                                                                                                              |
| ------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/web`    | Next.js 16 App Router                                    | Tailwind + `cn` from `@dimensiondev/utils/cn`; shared components from `@dimensiondev/ui`                                                                                                                                                                            |
| `apps/wallet` | TanStack Start (Vite 7 + nitro)                          | Tailwind + shadcn/ui primitives in `src/components/ui/` (Radix) + `cn` from `@dimensiondev/utils/cn`; `@dimensiondev/ui` (ADR 0009); perps UI in `src/components/Perps/` on `@dimensiondev/perps` + the published `perps-core` / `perps-react` / `kline-*` packages |
| `apps/chat`   | Next.js                                                  | Tailwind + `cn`; `@dimensiondev/orb-chat`; `@dimensiondev/ui` (ADR 0007)                                                                                                                                                                                            |
| `apps/dm`     | Vite SPA + TanStack Router (browser-only, iframe bridge) | Tailwind + `cn`; `@dimensiondev/ui` (ADR 0008)                                                                                                                                                                                                                      |
| `apps/ui`     | Next.js design catalog                                   | Tailwind + `cn`; renders the `@dimensiondev/ui` catalog                                                                                                                                                                                                             |
| `packages/ui` | React library (Layer 1.5)                                | Tailwind + `cn`; the shared component source that the apps consume                                                                                                                                                                                                  |

### Common review flags

- A local `cn` wrapper, or `clsx` / `tailwind-merge` imported directly. Every app uses `cn` from `@dimensiondev/utils/cn`; apps/wallet's `#/lib/utils.js` is gone.
- A component copied into an app when `packages/ui` already exports it. Search `packages/ui/src/` before accepting a new `components/` file that looks generic.
- A raw `import('#/configs/wagmiClient.js')` (or `'#/configs/appkit.js'`) anywhere in apps/web other than `configs/wagmiClientLoader.ts`. `rules/eslint-wallet-stack-lazy-boundary.mjs` explains why: it re-inflates every page's client bundle.
- An app importing another app's `@dimensiondev/envs/<app>` entry (`web`, `wallet`, `dm`). `rules/eslint-envs-app-boundaries.mjs` errors on it; the `./web` entry throws in the browser-only dm bundle.
- Any import of `react-native`, `tamagui`, `@tamagui/*` or `@dimensiondev/rn-ui`. The architecture test forbids them, and a dependency on them in `package.json` fails the same test.
- Treating apps/wallet as native (no `AsyncStorage`, no Expo APIs, no Metro-only assumptions). It is a browser app with the same storage as apps/web.

## 8. Build & CI

Firefly CI:

| Check         | Workflow      | What it runs                                                                                                                                                                                                                                                                                                                                                                                |
| ------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `code-checks` | `ci.yml`      | One job, in order: `npx eslint . --quiet --cache`, `pnpm run typecheck` (TypeScript 7 native `tsc --build`), `pnpm run test` (Vitest per package via turbo), knip (unused files block; unused exports/types warn), jscpd, `node .github/scripts/validate-agent-config.mjs` (shared agent config, skills, hooks). Later steps still run after a failure; the Summary step lists every result |
| `pr-lint`     | `pr-lint.yml` | Two steps: PR title follows the conventional commit format; PR title or body should contain an `FW-XXXX` Jira key (missing keys are auto-labelled `no-jira`; Dependabot is skipped)                                                                                                                                                                                                         |

`code-checks` runs on push to `main` (and `workflow_dispatch`), not on feature-branch pushes. `pr-lint` still runs on every PR. `maintenance.yml` runs lingui and prettier on every push to an open PR targeting `main` (a newer push cancels the run for the previous commit), commits the result as the bot and dispatches `code-checks` on that commit (a first gate step keeps it from running again on its own commit), so a PR may gain a bot commit after the author's last push. The push is skipped when the branch moved or was deleted while the job ran. `ci.yml` runs on `main` so its pnpm, ESLint and turbo caches are available to every branch. `deploy-workers.yml` deploys `workers/**` on push to `main`; `publish-packages.yml` publishes packages to GitHub Packages on manual dispatch.

If a PR changes `.github/workflows/*.yml`, review the change carefully for:

- Removed checks (loss of coverage).
- Added secrets / changed permissions.
- New external actions that haven't been vetted.

## 9. Common Anti-Patterns to Flag

- Direct `next/image` / `next/link` / `next/dynamic` import → use ESM shim. `useRouter` from `next/navigation` → use `@bprogress/next`; `usePathname` from `next/navigation` → use `#/esm/navigation.js` (locale-stripped, hydration-safe); other `next/navigation` exports go direct.
- `clsx` / `cx` / template-literal `className` → use `cn`.
- Relative `../` imports → use `#/` alias with `.js`.
- Missing `'use client'` directive in a file that uses hooks under `app/`.
- `'use client'` not on the first line.
- Non-trivial component not wrapped in `memo()`.
- Hardcoded English string in JSX/TS without Lingui macro.
- Wrong Lingui macro import path (`@lingui/macro` instead of `@lingui/react/macro` or `@lingui/core/macro`).
- Layer-hierarchy violation (see § 1).
- Any item in the § 7 review flags.

`scripts/check-diff.sh` greps the changed files for the mechanical ones (layers, relative imports, class names, shims, `useRouter`, envs entries, forbidden UI packages, wagmi loader).
