# Drawing icons in code: `design.py` and `toolkit.py`

Code-drawn glyphs live in `packages/icons/scripts/design.py`; the primitives are in `packages/icons/scripts/toolkit.py`. Running `pnpm --filter @dimensiondev/icons design` executes `design.py`, which writes `svg/outline/<name>.svg`, `svg/filled/<name>.svg` for every registered glyph and `scripts/designed.json` (metadata), then runs the generator. Needs Python 3 with `shapely` (`pip3 install shapely`); `rsvg-convert` is handy for previews.

## Declaring a glyph

```python
@icon('close-square', 'actions', ['dismiss'])          # name, category, keywords
def _():
    return [box(4, 4, 20, 20), x_mark(12, 12, 4)]      # list of parts, drawn in order
```

`@icon(..., filled=[...])` takes raw SVG element strings to override the derived filled style (used by `user-check`, `user-remove`).

## Parts

Coordinates are on the 24 grid, at the stroke centre line. Paths use absolute `M L H V C A Z` only.

| Part                                       | Outline                         | Filled                                                                                    |
| ------------------------------------------ | ------------------------------- | ----------------------------------------------------------------------------------------- |
| `mark(d)`                                  | 1.75 stroke                     | knocked out of any solid it overlaps; the part outside a solid stays a stroke             |
| `link(d)`                                  | 1.75 stroke                     | merged into the solids it touches, never knocked out; use for handles, stems and shackles that join a `shape` |
| `shape(d)`                                 | 1.75 stroke                     | the enclosed area plus its stroke becomes solid (an open path is closed for the fill)     |
| `solid(d)`                                 | filled area (evenodd)           | filled; knocked out where it sits inside another solid                                    |
| `box(x0, y0, x1, y1, notch='tl', role=…)`  | rectangle with notched corner   | solid rectangle minus the 1.75 corner square; `notch` = `tl`/`tr`/`bl`/`br`/`None`; `role='mark'` keeps it a stroke |
| `circle(cx, cy, r, role='shape')`          | stroked circle                  | `shape`: solid disc; `role='mark'`: ring knocked out / kept as stroke                      |
| `dot(x, y, s=1.75)`                        | filled pixel square             | knocked out inside a solid                                                                |

Helpers in `design.py`: `x_mark(cx, cy, r, gap=0.614)` draws an X with the open centre pixel; `poly(points)` builds a closed path. In `toolkit.py`: `rotate_path(d, deg)`, `shift_path(d, dx, dy)`, `scale_path(d, s)`, `flip_x(d)`, `flip_y(d)` (arc sweep is flipped correctly), and `geom_to_d(shapely_geometry)` for custom filled overrides.

## Recipes

```python
box(4, 4, 20, 20)                                  # square container, notched top-left
circle(12, 12, 9)                                  # round container
mark('M12 7.5V16.5M7.5 12H16.5')                   # plus inside a container
mark('M8.5 5L15.5 12L8.5 19')                      # chevron
mark('M21.5 12H2.5M8.157 6.343L2.5 12L8.157 17.657')   # long arrow (5.66 arms)
dot(8, 12), dot(12, 12), dot(16, 12)               # ellipsis
mark(rotate_path('M8.75 12L15.25 12', -45))        # anything diagonal: draw straight, rotate
shape(flip_y(THUMB_UP))                            # mirrored sibling
```

Reuse Figma geometry where a glyph extends a Figma one: copy the path from `svg/outline/<figma-icon>.svg` (see `FOLLOW_BODY` / `FOLLOW_HEAD` in `design.py`, built from Figma's `user-add`).

## Previewing

Render both styles at 40 and 16 px before opening the catalog:

```bash
cd packages/icons
for s in outline filled; do sed 's/currentColor/#08090A/g' svg/$s/<name>.svg > /tmp/i.svg; rsvg-convert -w 48 -h 48 /tmp/i.svg -o /tmp/<name>-$s.png; done
```

Then check it in the catalog next to its neighbours (step 5 of the skill).

## Gotchas

- `mark` and `shape` paths with a join sharper than ~84° get `stroke-miterlimit="1.5"` (a bevel), and the filled style clips the same corners. `solid` paths are not touched: draw their acute corners as a square step yourself (see `bookmark`).
- A `mark` that crosses a `shape` boundary is split: the inside part is knocked out, the outside part stays a stroke. Check calendars/clips/handles in the filled preview.
- Keep holes in `solid` paths as separate subpaths; they are written with `fill-rule="evenodd"`.
- The derived filled path samples curves to polygons; that is expected. Don't hand-edit the generated SVG; change the parts.
- `design.py` rewrites every designed glyph and `designed.json` on each run; Figma glyphs (`scripts/figma.json`) are untouched.
