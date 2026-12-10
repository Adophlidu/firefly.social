# @dimensiondev/icons

The Firefly icon set. One React component per glyph, each with an `outline` (default) and a `filled` (selected) style, drawn on a 24 grid with a 1.75 stroke. Internal workspace package, never published.

```tsx
import { HomeIcon } from '@dimensiondev/icons/HomeIcon';

<HomeIcon className="size-6" />
<HomeIcon className="size-5" variant="filled" />
```

- Adding a glyph: follow `.agents/skills/design-icon/SKILL.md`.
- Guidelines and the full catalog: apps/ui › Iconography and › Icons. Figma source: Firefly Foundations › Iconography.
- `svg/outline/*.svg` and `svg/filled/*.svg` are the source of truth. A glyph with no solid form may be outline-only (no `svg/filled` file; `variant="filled"` then renders the outline). `src/*Icon.tsx` and `src/manifest.ts` are generated; do not edit them by hand.
- Figma icons are copied as exported (metadata in `scripts/figma.json`). Icons the library does not have are drawn in `scripts/design.py` with the toolkit in `scripts/toolkit.py`, which applies the construction rules (stroke, notched corner, open centre pixel, pixel dots) and derives the filled style.
- Regenerate after changing an SVG: `pnpm --filter @dimensiondev/icons generate`. After changing `design.py`: `pnpm --filter @dimensiondev/icons design` (needs Python 3 with `shapely`).
- Brand marks, illustrations and OG backgrounds are not icons; they stay in `@dimensiondev/assets`.
