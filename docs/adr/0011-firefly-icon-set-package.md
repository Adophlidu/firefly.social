# One Firefly icon set in `@dimensiondev/icons`

- Status: accepted
- Date: 2026-10-16
- Related: 0004 (its "route every icon through `@dimensiondev/assets`" rule is superseded here), 0010 (layers)

## Context

Icons came from four places: `@heroicons/react` (web, ui, chat, dm and `packages/ui`), `lucide-react` (wallet), ~400 SVGs in `@dimensiondev/assets` imported through SVGR, and SVGs or inline `<svg>` JSX scattered through each app. Viewboxes ranged over 12 to 25, stroke and fill glyphs were mixed, and the same concept had several drawings (`close.svg`, `XMarkIcon`, lucide `X`). The design team published a Firefly icon library with written guidelines (Firefly Foundations › Iconography): a 24 grid, a 1.75 stroke, outline and filled styles, and the ◼︎ square from the logo drawn into every glyph.

## Decision

1. Add `packages/icons` (`@dimensiondev/icons`, Layer 0, React only). Every glyph is one component (`HomeIcon`, …) with `variant: 'outline' | 'filled'`, generated from `svg/outline` and `svg/filled`.
2. Glyphs from the Figma library are copied as exported. A glyph the library lacks is drawn in `scripts/design.py` with a toolkit that applies the construction rules (1.75 butt-cap stroke, notched corner, open centre pixel, pixel dots) and derives the filled style, so new icons match without hand-tuning.
3. Remove `@heroicons/react` and `lucide-react`, and delete UI-icon SVGs from `@dimensiondev/assets` and the apps once nothing imports them. Brand marks (chains, tokens, social platforms, partners), illustrations and OG backgrounds are not icons and stay in `@dimensiondev/assets` or `public/`.
4. The guidelines and the full catalog live in apps/ui (Iconography, Icons).

## Consequences

- There is one place to look for an icon and one API to use it; selected states are `variant="filled"` instead of separate `*.selected.svg` files.
- Asset colours that were baked into SVG fills now come from the SVG `color` attribute or a text colour class at the call site.
- Icons drawn in code still need design review; they are marked "Firefly" in the catalog until the design team adds them to Figma.
- `pnpm --filter @dimensiondev/icons design` needs Python 3 with `shapely`; regenerating Figma-only changes needs only Node.
