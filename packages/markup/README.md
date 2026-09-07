# @dimensiondev/markup

One content token model + parsers for Firefly. See [#10320](https://github.com/DimensionDev/firefly-social/issues/10320).

Every source string — a plaintext social post, a GFM article body, a Snapshot
proposal — parses into the same `Document`, then a single renderer
(`@dimensiondev/ui/MarkupRenderer`) draws it.

```
source string ──▶ parseMarkdown() | parsePlaintext()  ──▶  Document (blocks)
                                                              │
                            detectEntities(doc, opts) ────────┤  one shared inline pass
                                                              ▼
                                                     Document (blocks + entity inlines)
```

- **`parseMarkdown(src, opts)`** — `remark-parse` + `remark-gfm` (+ optional
  `remark-breaks`, `preprocess`) → `Document`. Full GFM: headings, tables, lists,
  blockquotes, code, images.
- **`parsePlaintext(src, opts)`** — blank lines split paragraphs, single newlines
  are hard breaks. **No markdown parsing** — `*x*`, `# x`, `1.` stay literal.
- **`detectEntities(doc, { source, facets, enabled })`** — one pass over every
  text run: resolves `@mention` / `$cashtag` / `#hashtag` / `/channel` / URL /
  address / email. `facets` (from the source API) is applied first, the regex
  detectors fill the rest. Fixed priority (no load-bearing ordering); never
  descends into links or inline code; idempotent.
    - `EntityFacets = { mentions?: KnownMention[]; links?: KnownLink[] }` — resolved
      mentions (matched by handle) and links (raw text kept, real `href` attached).
    - `knownMentions` is a shorthand for `facets: { mentions }`.
    - **`bskyFacetsToEntityFacets(facets, text)`** turns Bluesky
      `app.bsky.richtext.facet[]` (UTF-8 byte offsets) into `EntityFacets`.
      Farcaster / Lens / Twitter adapters are Firefly-provider-shaped and live in
      `apps/web`.

Pure data — no React. Layer 1 (see `.claude/commands/architecture.md`).

Not yet wired into any app. `MarkupServices` (the app-provided data/navigation
behind entity chips) lives in `@dimensiondev/ui`.
