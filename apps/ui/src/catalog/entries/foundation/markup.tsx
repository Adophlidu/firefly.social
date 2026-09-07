import '@dimensiondev/ui/ArticleMarkup.css';
import '@dimensiondev/ui/SnapshotMarkup.css';

import type { CatalogCategory } from '#/catalog/types.js';
import {
    MarkupRendererArticleDemo,
    MarkupRendererPostDemo,
    MarkupRendererServicesDemo,
    MarkupRendererSnapshotDemo,
} from '#/components/catalog/foundation/markup/MarkupRendererDemo.js';

const USAGE = `import { parseMarkdown, detectEntities, ALL_ENTITIES } from '@dimensiondev/markup';
import { MarkupRenderer } from '@dimensiondev/ui/MarkupRenderer';

const document = detectEntities(parseMarkdown(body), { enabled: ALL_ENTITIES });

<MarkupRenderer document={document} className="snapshot-markup" />`;

export const markupCategory: CatalogCategory = {
    slug: 'markup',
    section: 'foundation',
    label: 'Markup',
    description:
        'Post / article / Snapshot body renderer. @dimensiondev/markup parses any source string — a plaintext post, a GFM article, a Snapshot proposal — into one Document token tree; @dimensiondev/ui/MarkupRenderer draws it. Source-agnostic: it only sees tokens plus the MarkupServices from context. See GH #10320.',
    entries: [
        {
            slug: 'snapshot-body',
            title: 'Snapshot Body (full GFM)',
            description:
                'parseMarkdown → the full block set: headings, a GFM table, ordered + unordered lists, a blockquote, and a fenced code block. Entities (autolinked URL, #grants, vitalik.twitter) come from the shared detectEntities pass and render via defaultMarkupServices (plain styled text / links). The .snapshot-markup class supplies the block styling apps/web uses.',
            examples: [{ render: <MarkupRendererSnapshotDemo />, usage: USAGE }],
        },
        {
            slug: 'article-body',
            title: 'Article Body (keep-list via `allow`)',
            description:
                'The same renderer over an article body, with `allow` restricted to the article keep-list — the same content minus tables and fenced code, dropped at render time rather than in the parser. `enabled: DEFAULT_ENABLED` skips the $symbol / address detectors that long-form prose does not want.',
            examples: [
                {
                    render: <MarkupRendererArticleDemo />,
                    usage: `const document = detectEntities(parseMarkdown(body), { enabled: DEFAULT_ENABLED });

<MarkupRenderer
  document={document}
  allow={['paragraph', 'heading', 'list', 'listItem', 'blockquote', 'image', 'thematicBreak']}
  className="markup"
/>`,
                },
            ],
        },
        {
            slug: 'plaintext-post',
            title: 'Plaintext Post',
            description:
                'parsePlaintext — NOT markdown, so `*x*` / `# x` / `1.` stay literal; blank lines split paragraphs, single newlines are hard breaks. Entities come from facets first (resolved @mentions, and a t.co link whose real href is attached) then the regex pass. Chips are defaultMarkupServices plain text here.',
            examples: [
                {
                    render: <MarkupRendererPostDemo />,
                    usage: `const document = detectEntities(parsePlaintext(text), {
  source,
  enabled: ALL_ENTITIES,
  facets: { mentions, links }, // from the source API
});

<MarkupRenderer document={document} className="markup" />`,
                },
            ],
        },
        {
            slug: 'injected-services',
            title: 'Injected MarkupServices',
            description:
                'The same post wrapped in a MarkupServicesProvider that supplies renderMention / renderCashtag / renderChannel / LinkComponent. This is the seam each app fills — apps/web wires its profile hover-card, token card, confirm-leaving Link; apps/dm uses the defaults. The renderer never learns which source the content came from.',
            examples: [
                {
                    render: <MarkupRendererServicesDemo />,
                    usage: `import { MarkupServicesProvider } from '@dimensiondev/ui/markupServices';

<MarkupServicesProvider value={fireflyMarkupServices}>
  <MarkupRenderer document={document} className="markup" />
</MarkupServicesProvider>`,
                },
            ],
        },
    ],
};
