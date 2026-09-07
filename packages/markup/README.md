# @dimensiondev/markup

One content token model + parsers for Firefly. **Phase 0 spike for [#10320](https://github.com/DimensionDev/firefly-social/issues/10320).**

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
- **`detectEntities(doc, { source, knownMentions, enabled })`** — one pass over
  every text run: resolves `@mention` (API list first, regex fallback), `$cashtag`,
  `#hashtag`, `/channel`, URL, address, email. Fixed priority (no load-bearing
  ordering); never descends into links or inline code; idempotent.

Pure data — no React. Layer 1 (see `.claude/commands/architecture.md`).

Not yet wired into any app. `MarkupServices` (the app-provided data/navigation
behind entity chips) lives in `@dimensiondev/ui`.
