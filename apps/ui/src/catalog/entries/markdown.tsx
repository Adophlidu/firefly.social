import type { CatalogCategory } from '#/catalog/types.js';
import {
    ARTICLE_EXCERPT_PREVIEW_SAMPLES,
    ArticleExcerptPreviewDemo,
} from '#/components/catalog/markdown/ArticleExcerptPreviewDemo.js';
import {
    MarkdownDemo,
    MarkdownStreamingDemo,
    SEARCH_CITATION_TURNS,
} from '#/components/catalog/markdown/MarkdownDemo.js';
import { MARKDOWN_SAMPLES } from '#/components/catalog/markdown/markdownSamples.js';
import {
    PriceChartCardDemo,
    PriceChartCardDownDemo,
    PriceChartCardEmptyDemo,
    PriceChartCardPendingDemo,
    SimplePriceChartDemo,
} from '#/components/catalog/markdown/PriceChartCardDemo.js';

const USAGE = `import { Markdown } from '@dimensiondev/ui/Markdown';

<Markdown>{text}</Markdown>
<Markdown streaming>{streamingText}</Markdown>`;

export const markdownCategory: CatalogCategory = {
    slug: 'markdown',
    label: 'Markdown',
    description:
        'Agent streaming reply body. Live @dimensiondev/ui/Markdown — GitHub Flavored Markdown plus CJK-friendly strong, chip links, and fenced CodeBlock highlighting once the reply settles.',
    entries: [
        {
            slug: 'article-excerpt-preview',
            title: 'Article Excerpt Preview',
            description:
                'Live @dimensiondev/ui/ArticleExcerptPreview — cover-sized inline preview used on article timeline cards when there is no hero image. Headings and lists flatten into one block; emphasis is parsed but rendered at regular weight.',
            examples: [
                {
                    label: 'timeline',
                    description: 'CJK article body, same 510×260 frame as a hero image.',
                    render: <ArticleExcerptPreviewDemo markdown={ARTICLE_EXCERPT_PREVIEW_SAMPLES.timeline} />,
                    usage: `import { ArticleExcerptPreview } from '@dimensiondev/ui/ArticleExcerptPreview';

<ArticleExcerptPreview markdown={preview} />`,
                },
                {
                    label: 'mixed markdown',
                    description: 'Headings, lists, and emphasis flatten into regular-weight inline text.',
                    render: <ArticleExcerptPreviewDemo markdown={ARTICLE_EXCERPT_PREVIEW_SAMPLES.mixed} />,
                    usage: `<ArticleExcerptPreview markdown={preview} />`,
                },
            ],
        },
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
            slug: 'client-tools',
            title: 'Client Tools',
            description:
                'HTML comments the agent emits after a matching server tool. The client pulls the inner @firefly/ fence, validates the JSON against @dimensiondev/client-tools, and mounts a card in place of the comment. @firefly/price-chart loads Firefly market-chart data from ticker + CoinGecko id + range, and the CoinGecko logo from /v2/token/single_token. @firefly/sandbox-preview mounts SandboxPreviewCard from an allowlisted https URL. Unknown names, extra keys, and invalid JSON render nothing.',
            examples: [
                {
                    description:
                        'price-chart fetches a live ETH figure from the payload id. sandbox-preview mounts the compact preview card.',
                    render: <MarkdownDemo source={MARKDOWN_SAMPLES.clientTools} />,
                    usage: `<!-- firefly-ui
\`\`\`@firefly/price-chart
{"ticker":"ETH","id":"ethereum","range":"7d"}
\`\`\`
-->`,
                },
            ],
        },
        {
            slug: 'sandbox-preview',
            title: 'Sandbox Preview',
            description:
                'Live @dimensiondev/ui/SandboxPreviewCard mounted from an @firefly/sandbox-preview comment. The payload copies url + kind from sandbox_preview. Non-*.vercel.run hosts render nothing. Chat wires open / download / liveness; this catalog page uses the default new-tab click.',
            examples: [
                {
                    label: 'html comment',
                    description: 'Canonical firefly-ui comment after the sentence it supports.',
                    render: <MarkdownDemo source={MARKDOWN_SAMPLES.sandboxPreview} />,
                    usage: `<!-- firefly-ui
\`\`\`@firefly/sandbox-preview
{"url":"https://example.vercel.run/index.html","kind":"html"}
\`\`\`
-->`,
                },
                {
                    label: 'formats',
                    description: 'PDF, Markdown, and external files pick an icon and subtitle from kind + title.',
                    render: <MarkdownDemo source={MARKDOWN_SAMPLES.sandboxPreviewFormats} />,
                    usage: `{"url":"https://example.vercel.run/report.pdf","kind":"pdf","title":"report.pdf"}`,
                },
            ],
        },
        {
            slug: 'price-chart',
            title: 'Price Chart',
            description:
                'Live @dimensiondev/ui/PriceChartCard — same PriceChart as token detail (/token/dex|cex). Pass ticker + CoinGecko id (+ optional range) and the card fetches /v2/token/token_market_chart plus the CoinGecko logo from /v2/token/single_token. You can still pass records to skip the series request. Range chips refetch. Recharts loads behind Suspense.',
            examples: [
                {
                    label: 'token figure',
                    description: 'Live ETH from Firefly. Range chips refetch 24h / 7d / 30d. Hover pins a point.',
                    render: <PriceChartCardDemo />,
                    usage: `import { PriceChartCard } from '@dimensiondev/ui/PriceChartCard';

<PriceChartCard ticker="ETH" id="ethereum" title="Ethereum" range="7d" />`,
                },
                {
                    label: 'bitcoin',
                    description: 'Same card with id="bitcoin". Stroke follows the live window.',
                    render: <PriceChartCardDownDemo />,
                    usage: `<PriceChartCard ticker="BTC" id="bitcoin" title="Bitcoin" range="7d" />`,
                },
                {
                    label: 'pending',
                    description: 'Forced skeleton — same state as an in-flight fetch.',
                    render: <PriceChartCardPendingDemo />,
                    usage: `<PriceChartCard ticker="ETH" price="-" records={[]} range="7d" pending />`,
                },
                {
                    label: 'empty',
                    description: 'Settled payload with no points — no JSON leak, no fake series.',
                    render: <PriceChartCardEmptyDemo />,
                    usage: `<PriceChartCard ticker="ETH" price="-" records={[]} range="7d" />`,
                },
                {
                    label: 'compact line',
                    description:
                        'Live @dimensiondev/ui/SimplePriceChart — ETH 24h from the same Firefly series helper.',
                    render: <SimplePriceChartDemo />,
                    usage: `import { SimplePriceChart } from '@dimensiondev/ui/SimplePriceChart';

<SimplePriceChart records={records} variant="line" className="size-full" />`,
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
