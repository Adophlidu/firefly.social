# @dimensiondev/design

Shared design tokens for every Firefly app under `apps/` (`web`, `wallet`, `chat`, `dm`, `ui`).
Internal only — never published.

Two entry points, kept in lockstep:

| Import                                     | What it is                                                                                                                                                |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@dimensiondev/design/styles/tokens.css`   | The `:root` / `@media (prefers-color-scheme: dark)` / `.light` / `.dark` CSS custom properties (`--color-*`, `--m-*`, `--plyr-*`, `--snap-palette-*`, …). |
| `@dimensiondev/design/tailwind/colors.cjs` | The Tailwind-name → `var(--…)` map, spread into each app's `theme.extend.colors`.                                                                         |

## Usage

`src/**/globals.css` (first line, before `@tailwind`):

```css
@import '@dimensiondev/design/styles/tokens.css';

@tailwind base;
@tailwind components;
@tailwind utilities;
```

`tailwind.config.cjs`:

```js
const sharedColors = require('@dimensiondev/design/tailwind/colors.cjs');

module.exports = {
    theme: {
        extend: {
            colors: {
                ...sharedColors,
                // app-local only (e.g. shadcn HSL, wallet ui-v2-*)
            },
        },
    },
};
```

## Scope

App-local tokens stay in their app and are **not** moved here:

- `apps/wallet` shadcn HSL tokens — `@layer base` in `apps/wallet/src/globals.css`
- `apps/wallet` `--ui-v2-*` tokens — `apps/wallet/src/styles/ui-v2.css`
- `apps/web` `.preview-actions` — a deliberately theme-frozen container re-scope

## Editing

`styles/tokens.css` was extracted from `apps/web/src/app/globals.css` (the
superset), minus tokens no app references. Change a value here once; every app
picks it up. Never re-add per-app
copies of these blocks.
