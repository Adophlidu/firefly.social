---
name: design-icon
description: Adds a glyph to the Firefly icon set (@dimensiondev/icons), from Figma or drawn to the Firefly icon guidelines. Use when a UI needs an icon that packages/icons does not have yet.
---

# Designing a Firefly icon

Every UI icon in Firefly comes from `@dimensiondev/icons`. A new glyph either comes from the Figma library or is drawn in code to the same guidelines, and is then generated into a React component and listed in the apps/ui catalog. Background: `docs/adr/0011-firefly-icon-set-package.md`.

## Inputs

- What the icon means and where it is used (the call site, its size, whether it has a selected state).
- Optionally a Figma link, or an existing SVG / external icon it replaces.

## Hard rules

- Never add an external icon package, a loose `.svg` icon in an app, or inline `<svg>` icon JSX. Brand marks (chains, tokens, platforms, partners), illustrations and OG backgrounds are not icons; they stay in `@dimensiondev/assets` or `public/`.
- One concept, one icon. Search the set before adding (step 1); add keywords to an existing icon rather than a near-duplicate.
- Every icon ships `outline` and `filled`. Filled is the selected / active state of the same glyph, not a different drawing. Exception: a glyph whose solid form reads poorly may be outline-only (`@icon(..., filled=False)`, no `svg/filled` file); its `filled` variant renders the outline.
- 24 grid, 1.75 stroke, `currentColor` only. Full construction rules: [references/guidelines.md](references/guidelines.md).
- `svg/**` and `scripts/*.json|*.py` are the source of truth; `src/*Icon.tsx` and `src/manifest.ts` are generated. Never hand-edit generated files.

## Steps

1. **Search the set.** Open the catalog (apps/ui › Icons, `/ui/icons` on the apps/ui dev server) and search by meaning, not by the old name; or grep `packages/icons/scripts/figma.json` and `packages/icons/scripts/designed.json` (names + keywords). If one fits, use it and stop.
2. **Check Figma.** Firefly Foundations › Iconography holds the design team's library. Read [references/figma.md](references/figma.md) for the file and node ids and how to export a frame. If the glyph is there, copy it in (step 3a). If it is there but broken (see the known issues in that file), redraw it in code and tell the user so design can fix the frame.
3. **Add the glyph.**
    - a. **From Figma**: write `svg/outline/<name>.svg` and `svg/filled/<name>.svg` from the 24px symbols, colours replaced by `currentColor`, no clip paths; add an entry to `scripts/figma.json` (`source`, `figma` frame name, `category`, `keywords`).
    - b. **Drawn in code**: add a `@icon(...)` block to `packages/icons/scripts/design.py` using the toolkit (`box`, `circle`, `mark`, `shape`, `solid`, `dot`). The toolkit applies the construction rules and derives the filled style. API and recipes: [references/toolkit.md](references/toolkit.md). Reuse the geometry of related Figma glyphs (same container sizes, same arrowheads) so it sits in the family.
4. **Generate.** `pnpm --filter @dimensiondev/icons design` (code-drawn; needs Python 3 with `shapely`) or `pnpm --filter @dimensiondev/icons generate` (Figma-only change). The generator rejects baked colours, masks and clip paths.
5. **Review the drawing.** Look at it on the catalog page at 16 and 24 px, both styles, next to its category neighbours, in light and dark themes. Check the review list in [references/guidelines.md](references/guidelines.md#review-checklist). Iterate on the drawing, not on the call site.
6. **Use it.** `import { NameIcon } from '@dimensiondev/icons/NameIcon';` then `<NameIcon className="size-5" />`, `variant="filled"` for the selected state, a `color`/text class for status colours, `title` when the icon is the only label of a control. Details in [references/infrastructure.md](references/infrastructure.md).
7. **Verify.** Typecheck the touched workspaces (see `AGENTS.md` Verification), run the package's consumers' tests, and run `pnpm code-health`. In the PR, list the new icons and mark code-drawn ones for design review.

## References

- [references/guidelines.md](references/guidelines.md): the Figma guidelines, construction rules, naming, styles, colour, review checklist.
- [references/toolkit.md](references/toolkit.md): `scripts/design.py` and `scripts/toolkit.py` API with recipes.
- [references/figma.md](references/figma.md): where the library lives, how to export a frame, known issues in the Figma file.
- [references/infrastructure.md](references/infrastructure.md): `packages/icons` layout, generator, component API, the apps/ui pages, animated icons, tests.
