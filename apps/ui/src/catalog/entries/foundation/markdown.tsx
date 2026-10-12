import type { CatalogCategory } from '#/catalog/types.js';
import {
    MarkdownDemo,
    MarkdownStreamingDemo,
    SEARCH_CITATION_TURNS,
} from '#/components/catalog/foundation/markdown/MarkdownDemo.js';
import { MARKDOWN_SAMPLES } from '#/components/catalog/foundation/markdown/markdownSamples.js';

const USAGE = `import { Markdown } from '@dimensiondev/ui/Markdown';

<Markdown>{text}</Markdown>
<Markdown streaming>{streamingText}</Markdown>`;

export const markdownCategory: CatalogCategory = {
    slug: 'markdown',
    section: 'foundation',
    label: 'Markdown',
    description:
        'Agent streaming reply body. Live @dimensiondev/ui/Markdown — GitHub Flavored Markdown plus CJK-friendly strong, chip links, and fenced CodeBlock highlighting once the reply settles.',
    entries: [
        {
            slug: 'all-formats',
            title: 'All Formats',
            description:
                'Live @dimensiondev/ui/Markdown — one settled reply covering headings, emphasis, lists, a task list, a quote, a chip link, a highlighted fence, and a table. Isolated pages for each format are listed below.',
            examples: [
                {
                    render: <MarkdownDemo source={MARKDOWN_SAMPLES.overview} />,
                    usage: USAGE,
                },
            ],
        },
        {
            slug: 'headings',
            title: 'Headings',
            description:
                'H1 and H2 share the largest size (models usually lead with ##). H4–H6 tighten against a following list. Inline code inside a heading keeps the heading size and uses the mono stack.',
            examples: [
                {
                    render: <MarkdownDemo source={MARKDOWN_SAMPLES.headings} />,
                    usage: USAGE,
                },
            ],
        },
        {
            slug: 'emphasis',
            title: 'Emphasis',
            description:
                'Bold, italic, both, and GFM strikethrough. Asterisk strong after punctuation still closes when CJK text follows with no space. Two trailing spaces force a line break.',
            examples: [
                {
                    render: <MarkdownDemo source={MARKDOWN_SAMPLES.emphasis} />,
                    usage: USAGE,
                },
            ],
        },
        {
            slug: 'lists',
            title: 'Lists',
            description:
                'Unordered discs, ordered decimals, nested lists. An ordered list nested under another list puts markers inside. A list item may contain a nested paragraph.',
            examples: [
                {
                    render: <MarkdownDemo source={MARKDOWN_SAMPLES.lists} />,
                    usage: USAGE,
                },
            ],
        },
        {
            slug: 'task-lists',
            title: 'Task Lists',
            description: 'GFM checkboxes. The list drops its disc markers so the box lines up with the label.',
            examples: [
                {
                    render: <MarkdownDemo source={MARKDOWN_SAMPLES.taskLists} />,
                    usage: USAGE,
                },
            ],
        },
        {
            slug: 'blockquotes',
            title: 'Blockquotes',
            description:
                'Left border in the secondary color. Nested quotes indent another step. Inline marks still apply inside the quote.',
            examples: [
                {
                    render: <MarkdownDemo source={MARKDOWN_SAMPLES.blockquotes} />,
                    usage: USAGE,
                },
            ],
        },
        {
            slug: 'code',
            title: 'Code',
            description:
                'Inline code uses the light chip. An inline-code value that is exactly an HTTP(S) URL becomes a link. Settled fences render @dimensiondev/ui/CodeBlock with a code-bracket icon, language banner, copy, and highlight.js spans. Streaming fences skip highlighting.',
            examples: [
                {
                    label: 'inline',
                    render: <MarkdownDemo source={MARKDOWN_SAMPLES.inlineCode} />,
                    usage: USAGE,
                },
                {
                    label: 'fenced',
                    description: 'Settled — code-bracket icon and language id on the banner, syntax color in the body.',
                    render: <MarkdownDemo source={MARKDOWN_SAMPLES.fencedCode} />,
                    usage: USAGE,
                },
                {
                    label: 'fenced streaming',
                    description: 'streaming skips highlight.js so the tail can keep growing cheaply.',
                    render: <MarkdownDemo source={MARKDOWN_SAMPLES.fencedCode} streaming />,
                    usage: `<Markdown streaming>{text}</Markdown>`,
                },
            ],
        },
        {
            slug: 'tables',
            title: 'Tables',
            description:
                'GFM tables. The wrapper scrolls horizontally when columns overflow. Numeric columns in the sample use right alignment. Inline code is allowed in cells.',
            examples: [
                {
                    render: <MarkdownDemo source={MARKDOWN_SAMPLES.tables} />,
                    usage: USAGE,
                },
            ],
        },
        {
            slug: 'links',
            title: 'Links',
            description:
                'Descriptive labels stay underlined text links. A label that is the URL, a host, or a numeric citation becomes a hostname chip with a favicon and hover preview. Autolinks and mailto work; data: URLs and relative hrefs are stripped to plain text.',
            examples: [
                {
                    render: <MarkdownDemo source={MARKDOWN_SAMPLES.links} />,
                    usage: USAGE,
                },
            ],
        },
        {
            slug: 'images',
            title: 'Images',
            description:
                'Only absolute HTTP(S) images load (lazy, no-referrer, rounded). Local paths and other schemes fall back to italic alt text.',
            examples: [
                {
                    render: <MarkdownDemo source={MARKDOWN_SAMPLES.images} />,
                    usage: USAGE,
                },
            ],
        },
        {
            slug: 'footnotes',
            title: 'Footnotes',
            description:
                'GFM footnotes ([^id] plus a definition list), Pandoc inline notes (^[source text]), and DeepSeek search citations. Inline notes are rewritten to GFM so the source text lands in the footnotes section instead of the sentence. Search tokens (turn0search0) become numbered marks that hover-preview and link to the web_search hit; used sources collect in the same footnotes section.',
            examples: [
                {
                    label: 'search citations',
                    description:
                        'The small numbered pills after the sentence are the footnotes. Hover for the source; the list under the rule is the same hits. Chat fills citationTurns from web_search automatically.',
                    render: (
                        <MarkdownDemo source={MARKDOWN_SAMPLES.searchCitations} citationTurns={SEARCH_CITATION_TURNS} />
                    ),
                    usage: `<Markdown citationTurns={turns}>{text}</Markdown>`,
                },
                {
                    label: 'gfm',
                    render: <MarkdownDemo source={MARKDOWN_SAMPLES.footnotes} />,
                    usage: USAGE,
                },
            ],
        },
        {
            slug: 'local-time',
            title: 'Local Time',
            description:
                'The agent quotes clock times in UTC wrapped as <time datetime="…">… UTC</time>. Once mounted, each one renders in the viewer’s timezone and app locale, with the UTC text as the tooltip. Before mount, or when the tag is malformed, unclosed, or not a date, the UTC text shows as written.',
            examples: [
                {
                    render: <MarkdownDemo source={MARKDOWN_SAMPLES.localTime} />,
                    usage: `<Markdown>{'Resets at <time datetime="2026-10-12T08:00:00Z">08:00 UTC</time>'}</Markdown>`,
                },
            ],
        },
        {
            slug: 'horizontal-rule',
            title: 'Horizontal Rule',
            description: 'A 1px rule in 10% main. ---, ***, or ___ on their own line.',
            examples: [
                {
                    render: <MarkdownDemo source={MARKDOWN_SAMPLES.horizontalRule} />,
                    usage: USAGE,
                },
            ],
        },
        {
            slug: 'streaming',
            title: 'Streaming',
            description:
                'Pass streaming while the assistant text is still growing. Frozen blocks stay mounted; only the tail re-parses. Fences in this mode skip syntax highlighting. The same source without streaming highlights once the reply settles.',
            examples: [
                {
                    label: 'growing',
                    description: 'Appends the source in chunks with streaming on — no highlight on the fence.',
                    render: <MarkdownStreamingDemo />,
                    usage: `<Markdown streaming>{streamingText}</Markdown>`,
                },
                {
                    label: 'settled',
                    description:
                        'The same source after the reply finishes — CodeBlock picks up the language and highlight.js.',
                    render: <MarkdownDemo source={MARKDOWN_SAMPLES.streaming} />,
                    usage: `<Markdown>{settledText}</Markdown>`,
                },
            ],
        },
    ],
};
