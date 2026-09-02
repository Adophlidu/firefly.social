import type { CatalogCategory } from '#/catalog/types.js';
import { MarkdownDemo } from '#/components/catalog/foundation/markdown/MarkdownDemo.js';
import {
    PriceChartCardDemo,
    PriceChartCardDownDemo,
    PriceChartCardEmptyDemo,
    PriceChartCardPendingDemo,
    SimplePriceChartDemo,
} from '#/components/catalog/product/client-tools/PriceChartCardDemo.js';
import { CLIENT_TOOL_SAMPLES } from '#/components/catalog/product/client-tools/samples.js';

export const clientToolsCategory: CatalogCategory = {
    slug: 'client-tools',
    section: 'product',
    label: 'Client Tools',
    description:
        'HTML comments the agent emits after a matching server tool. The client pulls the inner @firefly/ fence, validates the JSON against @dimensiondev/client-tools, and mounts a card in place of the comment. Unknown names, extra keys, and invalid JSON render nothing.',
    entries: [
        {
            slug: 'client-tools',
            title: 'Overview',
            description:
                'HTML comments the agent emits after a matching server tool. The client pulls the inner @firefly/ fence, validates the JSON against @dimensiondev/client-tools, and mounts a card in place of the comment. @firefly/price-chart loads Firefly market-chart data from ticker + CoinGecko id + range, and the CoinGecko logo from /v2/token/single_token. @firefly/sandbox-preview mounts SandboxPreviewCard from an allowlisted https URL. Unknown names, extra keys, and invalid JSON render nothing.',
            examples: [
                {
                    description:
                        'price-chart fetches a live ETH figure from the payload id. sandbox-preview mounts the compact preview card.',
                    render: <MarkdownDemo source={CLIENT_TOOL_SAMPLES.overview} />,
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
                    render: <MarkdownDemo source={CLIENT_TOOL_SAMPLES.sandboxPreview} />,
                    usage: `<!-- firefly-ui
\`\`\`@firefly/sandbox-preview
{"url":"https://example.vercel.run/index.html","kind":"html"}
\`\`\`
-->`,
                },
                {
                    label: 'formats',
                    description: 'PDF, Markdown, and external files pick an icon and subtitle from kind + title.',
                    render: <MarkdownDemo source={CLIENT_TOOL_SAMPLES.sandboxPreviewFormats} />,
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
    ],
};
