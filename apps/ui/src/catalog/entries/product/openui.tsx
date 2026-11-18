import type { CatalogCategory } from '#/catalog/types.js';
import { OpenUiReplyDemo, OpenUiStreamingDemo } from '#/components/catalog/product/openui/OpenUiReplyDemo.js';
import { fence, OPENUI_PROGRAMS, OPENUI_SAMPLES } from '#/components/catalog/product/openui/openUiSamples.js';

export const openUiCategory: CatalogCategory = {
    slug: 'openui',
    section: 'product',
    label: 'OpenUI',
    description:
        "The chat's OpenUI reply format: markdown prose with openui-lang programs rendered by @dimensiondev/ui/openui.",
    entries: [
        {
            slug: 'openui',
            title: 'Overview',
            description:
                'Live @dimensiondev/ui/openui/OpenUiReply. When the chat preference responseFormat is "openui", the agent writes markdown prose with ```openui-lang fences between paragraphs. AssistantMessage detects such a reply and hands it to OpenUiReply, which splits it into segments: prose goes through Markdown, each program gets its own lazily loaded OpenUI Renderer with the Firefly library (Box, Row, Col, Title, Text, Caption and the client-tool cards). Arguments are positional; a statement the parser cannot read only drops its node.',
            examples: [
                {
                    description: 'A headline answer between two paragraphs.',
                    render: <OpenUiReplyDemo source={OPENUI_SAMPLES.overview} />,
                    usage: `import { OpenUiReply } from '@dimensiondev/ui/openui/OpenUiReply';

<OpenUiReply streaming={streaming}>{reply}</OpenUiReply>

// reply:
Your subscription renews on **February 3**.

${fence(OPENUI_PROGRAMS.headline)}`,
                },
                {
                    label: 'streaming',
                    description:
                        'Replays the reply chunk by chunk. An unclosed program renders as it grows; a half-typed opening fence is held back so it never flashes as an empty code block.',
                    render: <OpenUiStreamingDemo />,
                    usage: `<OpenUiReply streaming>{partialReply}</OpenUiReply>`,
                },
            ],
        },
        {
            slug: 'openui-layout',
            title: 'Layout',
            description:
                'Layout nodes, named after ChatKit widgets, plus KeyValue for detail lists. Box is the root of every block; Row places 2–3 children side by side in equal, wrapping columns; Col stacks children inside a Row. Title, Text and Caption are plain-text leaves. Enum props fall back to a default while half-streamed, and containers nested past depth 4 draw nothing.',
            examples: [
                {
                    label: 'text',
                    description:
                        'Title(value, size?, weight?, textAlign?), Text(value, weight?, color?, textAlign?), Caption(value, textAlign?).',
                    render: <OpenUiReplyDemo source={OPENUI_SAMPLES.textStyles} />,
                    usage: fence(OPENUI_PROGRAMS.textStyles),
                },
                {
                    label: 'comparison',
                    description: 'A Row of two Cols comparing values.',
                    render: <OpenUiReplyDemo source={OPENUI_SAMPLES.comparison} />,
                    usage: fence(OPENUI_PROGRAMS.comparison),
                },
                {
                    label: 'key-value',
                    description:
                        'KeyValue(items) of KeyValueItem(label, value, color?): a vertical list of 4 to 12 facts about one thing. Long values such as a contract address wrap; color tints a verdict.',
                    render: <OpenUiReplyDemo source={OPENUI_SAMPLES.keyValue} />,
                    usage: fence(OPENUI_PROGRAMS.keyValue),
                },
                {
                    label: 'key-value in cards',
                    description: 'A KeyValue inside each Card of a Row: two things compared detail by detail.',
                    render: <OpenUiReplyDemo source={OPENUI_SAMPLES.keyValueInCards} />,
                    usage: fence(OPENUI_PROGRAMS.keyValueInCards),
                },
                {
                    label: 'centered',
                    description: 'align = "center" on Box, Row and Col.',
                    render: <OpenUiReplyDemo source={OPENUI_SAMPLES.centeredRow} />,
                    usage: fence(OPENUI_PROGRAMS.centeredRow),
                },
            ],
        },
        {
            slug: 'openui-cards',
            title: 'Cards',
            description:
                'Every @dimensiondev/ai-client-tools card is also an OpenUI component (TokenCard, PriceChart, PerpsCard, PredictionEvent, PredictionTrader, ArticleCard, WalletCard, TransactionCard, SocialPost, SocialProfile, SocialChannel, SandboxPreview, ImageGallery, DataChart), generated from the same schema and rendered through the same ClientToolCard. Required arguments come first, then optional ones, each in schema order. A card shows a skeleton while its program streams, and a reply draws at most four cards.',
            examples: [
                {
                    label: 'row',
                    description: 'Two live TokenCards side by side.',
                    render: <OpenUiReplyDemo source={OPENUI_SAMPLES.cardsRow} />,
                    usage: fence(OPENUI_PROGRAMS.cardsRow),
                },
                {
                    label: 'headline + chart',
                    description: 'A Title and Caption over a live PriceChart.',
                    render: <OpenUiReplyDemo source={OPENUI_SAMPLES.cardWithHeadline} />,
                    usage: fence(OPENUI_PROGRAMS.cardWithHeadline),
                },
                {
                    label: 'social + sandbox',
                    description: 'SocialProfile from inline fields and a SandboxPreview.',
                    render: <OpenUiReplyDemo source={OPENUI_SAMPLES.socialCards} />,
                    usage: fence(OPENUI_PROGRAMS.socialCards),
                },
                {
                    label: 'image gallery',
                    description:
                        'ImageGallery(images, title?): one to eight {url, alt, source?} copied from image_search. https only; each tile lazy-loads with no referrer, opens its source page, and drops out if the image fails.',
                    render: <OpenUiReplyDemo source={OPENUI_SAMPLES.gallery} />,
                    usage: fence(OPENUI_PROGRAMS.gallery),
                },
                {
                    label: 'single image',
                    description: 'One image runs the full width at 16:10 instead of a square tile.',
                    render: <OpenUiReplyDemo source={OPENUI_SAMPLES.gallerySingle} />,
                    usage: fence(OPENUI_PROGRAMS.gallerySingle),
                },
                {
                    label: 'bar chart',
                    description:
                        'DataChart(kind, labels, series, title?, unit?). bar compares categories. Every number is copied from a tool result; a series whose length differs from labels is not drawn.',
                    render: <OpenUiReplyDemo source={OPENUI_SAMPLES.barChart} />,
                    usage: fence(OPENUI_PROGRAMS.barChart),
                },
                {
                    label: 'line chart',
                    description:
                        'line with three series that share a unit; a legend appears once there is more than one.',
                    render: <OpenUiReplyDemo source={OPENUI_SAMPLES.lineChart} />,
                    usage: fence(OPENUI_PROGRAMS.lineChart),
                },
                {
                    label: 'card budget',
                    description: 'Six TokenCards in the program; only the first four render.',
                    render: <OpenUiReplyDemo source={OPENUI_SAMPLES.budget} />,
                    usage: fence(OPENUI_PROGRAMS.budget),
                },
            ],
        },
    ],
};
