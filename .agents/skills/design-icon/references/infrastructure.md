# Icon infrastructure

## `packages/icons` (`@dimensiondev/icons`)

Layer 0 package (imports nothing from the workspace; any package or app may import it). Ships source, no build step. See `packages/icons/README.md`.

```
packages/icons/
  svg/outline/<name>.svg   # source of truth, 24 grid, currentColor
  svg/filled/<name>.svg
  scripts/figma.json       # metadata for Figma glyphs (source, figma frame, category, keywords)
  scripts/designed.json    # metadata for code-drawn glyphs (written by design.py)
  scripts/design.py        # code-drawn glyph definitions
  scripts/toolkit.py       # drawing primitives and filled-style derivation
  scripts/generate.mjs     # svg/ -> src/*Icon.tsx + src/manifest.ts
  src/createIcon.tsx       # the component factory (hand-written)
  src/<Name>Icon.tsx       # generated, one per glyph
  src/manifest.ts          # generated, every icon + metadata (used by the catalog)
```

Commands:

- `pnpm --filter @dimensiondev/icons generate`: regenerate components from `svg/` and run prettier on `src/`.
- `pnpm --filter @dimensiondev/icons design`: run `design.py` (rewrites code-drawn SVGs and `designed.json`), then `generate`.

The generator fails on a missing metadata entry, a baked hex/`black`/`white` colour, or `url(...)` (masks, clip paths, gradients). jscpd ignores `packages/icons/src/**` because it is generated.

## Component API

```tsx
import { HomeIcon } from '@dimensiondev/icons/HomeIcon';
import type { IconComponent, IconProps } from '@dimensiondev/icons/createIcon';

<HomeIcon className="size-6" />                    // default box is 1em; size with size-* or width/height
<HomeIcon variant="filled" />                      // selected / active state
<HomeIcon color="#ff3545" />                       // status colour without a class
<HomeIcon title="Home" />                          // accessible name; without it the svg is aria-hidden
```

- `IconProps` is the SVG props minus `children`/`ref`, plus `variant` and `title`. Any SVG prop is forwarded to the `<svg>`.
- Pass icons around as `IconComponent` (e.g. a menu config) and render `<Icon variant="filled" />` for the selected state, as `apps/web/src/components/SideBar/MenuIcon.tsx` does.
- One import per icon (no barrel), so unused glyphs never reach a bundle.

## apps/ui catalog

- `/ui/icons` (`apps/ui/src/app/icons/`): every glyph from `ICON_MANIFEST`, search by name/keyword/Figma frame, outline/filled, 14–28 px, Figma vs Firefly source, click to copy the import.
- `/ui/iconography` (`apps/ui/src/app/iconography/page.tsx`): the guidelines with live examples. Update it when a construction rule changes.
- Dev: `pnpm --filter @dimensiondev/firefly-ui dev -- -p 3004`, then open `localhost:3004/ui/icons` (basePath `/ui`).

## Animated icons

Some surfaces animate parts of a glyph on hover. They keep the library's 24-grid paths split into named `<g>` groups, with the motion in a CSS file. When the base glyph changes, update these too:

- `packages/ui/src/SidebarMenuIcon.tsx` + `.css`: sidebar outlines (the selected state renders the library icon's filled variant).
- `packages/ui/src/EventGiftIcon.tsx` + `.css`: the events gift.
- `apps/wallet/src/components/FireflyWallet/QuickActionIcon.tsx` + `.css`: wallet quick actions.

Transform origins in those CSS files are in 24-grid units.

## Replacing an old icon at a call site

- Old SVGR asset imports (`import X from '@dimensiondev/assets/x.svg'`) carried an intrinsic width/height; when the call site sets no size, add `width`/`height` matching the old one so layout does not shift.
- Test files that mocked the old SVG (`vi.mock('@dimensiondev/assets/x.svg', ...)`) no longer need the mock; icons render as plain TSX. Keep a mock only when the test asserts on a test id, and mock `@dimensiondev/icons/<Name>Icon` by its named export.
- Delete the old SVG once nothing references it (`grep -r "<file>.svg" apps packages workers e2e`).

## Out of scope

Brand marks, illustrations, empty states and OG backgrounds stay in `@dimensiondev/assets` or an app's `public/`. Device chrome in mock screens (status-bar signal/wifi/battery), charts and avatars are drawn where they are used. `apps/hotpot` is a standalone microsite with no shared dependencies.
