# Firefly icon guidelines

The canonical, illustrated version is the Iconography page in apps/ui (`apps/ui/src/app/iconography/page.tsx`). This file is the checklist form of the same rules.

## Origin

The library is built from the brand's visual language: the ◼︎ square from the Firefly logo is drawn into every glyph, giving a pixel-based geometry and one consistent structure.

## The design team's rules (Figma)

1. Draw every icon in a 24×24 frame grid.
2. The vector sits directly under the frame with constraints set to Scale, so the icon scales correctly at every size.
3. A new wrapper is a new auto-layout frame holding the icon instance, made into a component (properties via Add variant).
4. Name icons `icon/{style}/{name}`, e.g. `icon/outline/search`. The code name is the same kebab-case `{name}`; the component is `PascalCase(name) + Icon`.
5. Five sizes: 14, 16, 20, 24, 28. One 24-grid source scales to all of them; the stroke scales with it (1, 1.25, 1.5, 1.75, 2).

## Construction (derived from the Figma library)

| Rule                    | Detail                                                                                                                                                                                                                                                                  | Figma examples                                  |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| Stroke                  | One 1.75 stroke on the 24 grid. Butt caps, mitre joins. No round caps or joins.                                                                                                                                                                                         | every outline                                   |
| Live area               | Artwork inside 2–22. Leave 2 px of air on all sides.                                                                                                                                                                                                                    |                                                 |
| Containers              | Circle: centre 12,12, radius 9 (3–21). Square: 4–20. Glyphs that share a container share its size so they line up when swapped.                                                                                                                                         | predictions, add-circle, events                 |
| Notched corner          | A rectangular container drops one stroke-square at one corner: the stroke stops 0.875 short of the corner on both sides. Filled removes the same 1.75 square from the solid. Default corner: top-left; bottom-left for home-like shapes.                                  | home, wallet, bookmark, events, image, gif      |
| Open centre pixel       | Where two strokes cross, leave the crossing pixel open: each stroke stops ~0.6 short of the centre on its axis.                                                                                                                                                         | close, clear, token, predictions                |
| Squared hub             | A small circle acting as a head or hub squares off one quadrant (top-right) instead of being a full circle.                                                                                                                                                              | user, settings (inner), user-add                |
| Pixel dots              | Dots, ellipses and short dashes are 1.75 squares (or 1.75-long dashes), never circles. `more` uses 2.75 squares.                                                                                                                                                         | more, comment, firefly-ai, alert-circle         |
| No sharp corners        | No convex corner sharper than ~84°. A sharper join is cut flat (bevel, `stroke-miterlimit="1.5"`; the toolkit adds it); where an acute corner sits on a straight side, end that side on a short square step instead (bookmark foot). 90° and wider stays a mitre.                    | bookmark, flag, play               |
| Arrowheads              | 45° arms. Long arrows: arm offset 5.66 (arrow-right). Arrows inside a container: ~3.7–4.                                                                                                                                                                               | arrow-right, transfer, arrow-up-circle          |
| Chevrons                | 7 × 7 legs: `M8.5 5L15.5 12L8.5 19`.                                                                                                                                                                                                                                    | chevron-*                                       |
| Open containers         | A tray or bracket leaves both corners open (strokes stop at 0.875 from the corner).                                                                                                                                                                                     | share, download, log-out                        |
| Curves                  | Allowed for genuinely round things (circles, hearts, bubbles, dollar S), never to soften corners.                                                                                                                                                                       | heart, dollar, chat                             |

## Styles

- **Outline** (default): the stroked glyph.
- **Filled** (selected / active): the outline silhouette made solid; inner details are knocked out at 1.75 width. Marks that sit outside the silhouette stay strokes. Line-only glyphs (arrows, chevrons, check, add) are identical in both styles.
- Do not invent a different drawing for filled. If a glyph has no meaningful solid form, filled may equal outline, or the glyph may be outline-only (no `svg/filled` file, `@icon(..., filled=False)` in `design.py`).

## Colour

`currentColor` only, in both stroke and fill. Status colours (danger red, success green) are set at the call site with a text colour class or the SVG `color` attribute, never baked into the artwork. No gradients, masks, clip paths or opacity.

## Naming

- Name by meaning, not by context: `arrow-up-circle` (keywords: withdraw), not `withdraw`. Product words go in `keywords`.
- Use the shared vocabulary: `add` / `subtract` / `close` / `check`, `-circle` and `-square` for container variants, `chevron-*` for chevrons and `arrow-*` for long arrows, `user-*` for people actions.
- Keep the Figma frame name in `figma` metadata even when the code name differs.

## Categories

`navigation`, `arrows`, `actions`, `status`, `social`, `media`, `files`, `commerce`, `time`, `security`, `system`. The catalog groups by these; add a new one only if none fits, and add it to `CATEGORY_ORDER` in `apps/ui/src/app/icons/IconCatalog.tsx`.

## Review checklist

- Reads at 16 px: no detail thinner than the stroke, no gaps smaller than ~1.5 that close up.
- Same optical weight and size as its neighbours: a circle glyph uses the r=9 container, a square glyph 4–20, solid-heavy glyphs are not visibly bigger.
- At least one Firefly signature (notched corner, open centre pixel, squared hub, pixel dot) where the shape allows it.
- Filled is the same silhouette, knock-outs are 1.75 wide, nothing disappears.
- No sharp corners: no mitre spike sharper than ~84° in either style (the toolkit bevels them; check solids and Figma copies by eye).
- No round caps, no baked colour, viewBox `0 0 24 24`.
- Name and keywords make it findable by the words a developer would search.
