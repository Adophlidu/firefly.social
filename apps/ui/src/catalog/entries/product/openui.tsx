import type { CatalogCategory } from '#/catalog/types.js';
import { OpenUiReplyDemo, OpenUiStreamingDemo } from '#/components/catalog/product/openui/OpenUiReplyDemo.js';
import { fence, OPENUI_PROGRAMS, OPENUI_SAMPLES } from '#/components/catalog/product/openui/openUiSamples.js';

type ProgramKey = keyof typeof OPENUI_PROGRAMS;
type SampleKey = keyof typeof OPENUI_SAMPLES;

/** One example: the reply rendered live, and the program it contains as Usage. */
function demo(label: string, description: string, key: ProgramKey & SampleKey, followups = false) {
    return {
        label,
        description,
        render: <OpenUiReplyDemo source={OPENUI_SAMPLES[key]} followups={followups} />,
        usage: fence(OPENUI_PROGRAMS[key]),
    };
}

/** A whole reply, several programs between prose: Usage shows the reply as the agent writes it. */
function recipe(label: string, description: string, key: SampleKey, followups = false) {
    return {
        label,
        description,
        render: <OpenUiReplyDemo source={OPENUI_SAMPLES[key]} followups={followups} />,
        usage: OPENUI_SAMPLES[key],
    };
}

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
                'Live @dimensiondev/ui/openui/OpenUiReply. When the chat preference responseFormat is "openui", the agent writes markdown prose with ```openui-lang fences between paragraphs. AssistantMessage detects such a reply and hands it to OpenUiReply, which splits it into segments: prose goes through Markdown, each program gets its own lazily loaded OpenUI Renderer with the Firefly library (layout, data, lists, actions and the client-tool cards, each on its own page here). Arguments are positional; a statement the parser cannot read only drops its node.',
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
                'Layout nodes, named after ChatKit widgets. Box is the root of every block; Row places 2–3 children side by side in equal, wrapping columns; Col stacks children inside a Row; Card groups a few nodes flush with the reply (no border or fill); Divider separates groups inside it. Title, Text and Caption are plain-text leaves. Enum props fall back to a default while half-streamed, and containers nested past depth 4 draw nothing.',
            examples: [
                demo(
                    'text',
                    'Title(value, size?, weight?, textAlign?), Text(value, weight?, color?, textAlign?), Caption(value, textAlign?, size?, tone?).',
                    'textStyles',
                ),
                demo(
                    'caption tones',
                    'Caption(value, textAlign?, size?, tone?): tone colours the text with success, warning, danger or neutral (default).',
                    'captionTones',
                ),
                demo('comparison', 'A Row of two Cols comparing values.', 'comparison'),
                demo('centered', 'align = "center" on Box, Row and Col.', 'centeredRow'),
                demo('divider', 'Divider() between the numbers and the details of a Card.', 'divider'),
                {
                    ...recipe(
                        'blocks in a card',
                        'A Callout, a List and a Table inside a Card. List, Callout and Table are full-width blocks: they sit in a Box, Card or Col, never directly in a Row.',
                        'blocksInCard',
                    ),
                    usage: fence(OPENUI_PROGRAMS.blocksInCard),
                },
            ],
        },
        {
            slug: 'openui-data',
            title: 'Data',
            description:
                'Nodes that present figures and facts: Stats of Stat for 2–4 headline numbers, Badge for a one-word verdict, Callout for the sentence to read before acting, Progress for one share, Stack for the parts of a whole, Range for where a value sits between two ends, KeyValue for a list of details, Table for 3 or more things on the same columns (with ✓/✗ status cells and a highlighted column), Gauge for one reading on a 0–100 dial, BarList for a ranking or per-dimension scores, and Countdown for the time left to a moment. Every figure is copied from a tool result. None of them is a card: they never count toward the four-card budget.',
            examples: [
                demo(
                    'stats + progress',
                    'Stats(items) of Stat(label, value, change?, trend?), then Progress(value, label?, color?). trend colours the change.',
                    'stats',
                ),
                demo('badges', 'Badge(label, color?): neutral, success, danger, warning.', 'badges'),
                demo(
                    'clipped badge',
                    'A Badge longer than its Row column is truncated; the full label stays in its title tooltip.',
                    'badgeClipped',
                ),
                demo(
                    'callout',
                    'Callout(body, title?, tone?): one or two sentences on a tinted surface for what the reader must see before acting. A Badge stays the one-to-three-word verdict.',
                    'callouts',
                ),
                demo(
                    'stack',
                    'Stack(items) of 2–6 {label, value, color?}: the bar shows each value as a share of the sum, the legend prints the value as written. Fewer than two valid parts, or a sum of 0, draws nothing.',
                    'stack',
                ),
                demo(
                    'range',
                    'Range(min, max, value, label?, unit?): a marker between two ends, clamped into [min, max]. min >= max or a non-number draws nothing. It may sit in a Row.',
                    'range',
                ),
                demo(
                    'key-value',
                    'KeyValue(items) of KeyValueItem(label, value, color?): a vertical list of 4 to 12 facts about one thing. Long values such as a contract address wrap; color tints a verdict.',
                    'keyValue',
                ),
                demo(
                    'key-value with copy',
                    'KeyValueItem(label, value, color?, copy?): copy adds a button that copies the value; the value stays text and never becomes a link. A value too long for the right-hand column drops under its label and wraps between words, or anywhere for an address.',
                    'keyValueCopy',
                ),
                demo(
                    'short address display',
                    'KeyValueItem(label, value, color?, copy?, shortAddress?): shortAddress displays addresses and hashes as "0x1234…abcd"; the full value stays in the title tooltip and copy button.',
                    'keyValueShortAddress',
                ),
                demo(
                    'narrow width',
                    'A KeyValue on a narrow column: long values drop under their labels instead of running over the next column.',
                    'keyValueNarrow',
                ),
                demo(
                    'key-value in cards',
                    'A KeyValue inside each Card of a Row: two things compared detail by detail.',
                    'keyValueInCards',
                ),
                {
                    ...recipe(
                        'gauge',
                        'Gauge(value, label?, zones?). zones split the dial into bands {to, label, color?}; the band holding the value is highlighted and printed. Values outside 0–100 are clamped.',
                        'gauge',
                    ),
                    usage: fence(OPENUI_PROGRAMS.gauge),
                },
                demo(
                    'gauges in a row',
                    'Two Gauges side by side; without zones the dial fills to the value.',
                    'gaugeRow',
                ),
                demo(
                    'gauges three across',
                    'Three Gauges in a Row: on a narrow column the dial shrinks and the value scales with it instead of overlapping the arc.',
                    'gaugeRowThree',
                ),
                demo(
                    'table',
                    'Table(columns, rows): 2–6 header strings, then 2–8 rows of {cells: {value, color?}[]}. Cells are plain strings; a row whose cell count differs from the columns is dropped. For two things use a Row of Cards, for a series use DataChart.',
                    'table',
                ),
                demo(
                    'table status + highlight',
                    'A cell may carry status: yes (✓), no (✗) or partial (dash), with its value "" or a short qualifier; the mark is read out as Yes, No or Partly. Table(columns, rows, highlight?) tints the column whose header equals highlight, for the recommended option.',
                    'tableStatus',
                ),
                demo(
                    'stat sparkline + before',
                    'Stat(label, value, change?, trend?, points?, from?). points draws a small line of the recent series, coloured by trend, or by where the series went when there is no trend. from prints the earlier value as "from → value".',
                    'statSparkline',
                ),
                demo(
                    'bar list',
                    'BarList(items) of up to 8 {label, value, display?, color?}: bars scaled to the largest value, display is the printed figure. Negative or unlabelled rows are dropped; all zeros draws nothing.',
                    'barList',
                ),
                demo(
                    'scorecard',
                    'A Title and Caption for the overall verdict over a BarList of 0–100 scores: the scorecard without a dedicated node.',
                    'scorecard',
                ),
                demo(
                    'countdown',
                    "Countdown(time, label?): ticks every second to an ISO 8601 time and prints the moment in the reader's locale. A time that has passed says Ended; one Date cannot read draws nothing.",
                    'countdown',
                ),
            ],
        },
        {
            slug: 'openui-lists',
            title: 'Lists & timelines',
            description:
                'EntityList is a client-tool card (@firefly/entity-list) for rankings and short lists: up to ten rows of avatar or logo, name, second line, and a value with its change. It counts as one card against the reply budget however many rows it has. Timeline is a layout node for steps and dated events, and List a layout node for reasons, risks and requirements.',
            examples: [
                demo(
                    'ranked list',
                    'EntityList(items, title?, ranked?). Each row is {name, href?, image?, subtitle?, value?, change?, trend?}. ranked numbers the rows; a row with a firefly.social href opens that page.',
                    'entityList',
                ),
                demo(
                    'people',
                    'Without images the row shows an initial. A link to any site other than a recognised firefly.social page is dropped, and the row stays.',
                    'entityListPeople',
                ),
                demo(
                    'steps',
                    'Timeline(items) of TimelineItem(title, time?, caption?, state?). done is green, current is ringed and bold, upcoming is muted.',
                    'timelineSteps',
                ),
                demo('history in a card', 'A dated Timeline inside a Card.', 'timelineHistory'),
                demo(
                    'list',
                    'List(items) of 3–8 ListItem(text, tone?). tone colours the disc marker; Timeline stays the node for ordered steps.',
                    'list',
                ),
                recipe(
                    'pros and cons',
                    'Two Lists, each in a Col of a Row, then a Callout: the pros/cons answer without a dedicated node.',
                    'prosCons',
                ),
                demo(
                    'checklist',
                    'Checklist(items) of up to 10 strings the reader ticks off. Ticks live in the page only and reset on reload.',
                    'checklist',
                ),
                demo(
                    'copy block',
                    'CopyBlock(text, title?): monospace text with its line breaks and a copy button. Past 12 lines it starts folded behind Show more.',
                    'copyBlock',
                ),
                demo(
                    'quote',
                    'Quote(text, source?, time?, url?): words copied from a tool result, cut at 400 characters, with who said them and when. An https url links the source, or names it by hostname when there is no source; any other url is dropped.',
                    'quote',
                ),
                demo(
                    'tag group',
                    'TagGroup(tags, max?) of up to 20 {label, tone?}: Badge-style tags that wrap. Past max (6 by default) the rest fold behind +N; a single extra tag shows instead.',
                    'tagGroup',
                ),
                demo(
                    'carousel',
                    'Carousel(children) of 3–8 Cards in one line that scrolls sideways and snaps, the next card peeking in. Only layout Cards are kept; it sits in a Box or TabItem like Row.',
                    'carousel',
                ),
            ],
        },
        {
            slug: 'openui-actions',
            title: 'Actions',
            description:
                'Link(label, href, variant?) opens a firefly.social page: a token, profile, post, wallet, prediction market, perps market or search. variant is link (inline text), primary (the one main action) or secondary. Only pages the chat recognises as link chips are followed, so a prompt-injected link cannot send the viewer anywhere else.',
            examples: [
                demo('variants', 'A primary and a secondary Link in a Row, then an inline link.', 'links'),
                demo(
                    'refused',
                    'Links to another site: the button is dropped, the inline link keeps its words as plain text.',
                    'linkRefused',
                ),
            ],
        },
        {
            slug: 'openui-interactive',
            title: 'Tabs, folds & follow-ups',
            description:
                "Tabs(children) shows two to four TabItem(label, children) views one at a time; every panel stays mounted, and the cards in all of them count against the reply's four. Collapsible(title, children, open?) is a native details element that starts folded; several in a row make an accordion. ActionChips(items) are up to four follow-up questions (each at most 60 characters) sent as the next user message: only the latest reply can send, so they draw nothing in older replies, shared threads or anywhere OpenUiReply has no onSendFollowup. Sources(items) lists Source(title, url) links under an answer: https only, with the real hostname shown and no favicon fetched.",
            examples: [
                demo('tabs', 'One fee comparison, a tab per chain.', 'tabs'),
                demo('collapsible', 'A headline number with the calculation and the risks folded away.', 'collapsible'),
                demo(
                    'action chips',
                    'Follow-ups under a reply; tap one to see what would be sent.',
                    'actionChips',
                    true,
                ),
                demo(
                    'sources',
                    'Sources under a summary. The javascript: source is dropped; the others show their hostname.',
                    'sources',
                ),
            ],
        },
        {
            slug: 'openui-cards',
            title: 'Cards',
            description:
                'Every @dimensiondev/ai-client-tools card is also an OpenUI component (TokenCard, PriceChart, PerpsCard, PredictionEvent, PredictionTrader, ArticleCard, WalletCard, TransactionCard, SocialPost, SocialProfile, SocialChannel, SandboxPreview, ImageGallery, DataChart, KnowledgeCard, EntityList, PostDraft), generated from the same schema and rendered through the same ClientToolCard. Required arguments come first, then optional ones, each in schema order. A card shows a skeleton while its program streams, and a reply draws at most four cards.',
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
                    label: 'card budget',
                    description: 'Six TokenCards in the program; only the first four render.',
                    render: <OpenUiReplyDemo source={OPENUI_SAMPLES.budget} />,
                    usage: fence(OPENUI_PROGRAMS.budget),
                },
            ],
        },
        {
            slug: 'openui-media',
            title: 'Media & charts',
            description:
                'Client-tool cards that carry what they draw: KnowledgeCard (@firefly/knowledge-card) for a short profile of one thing, ImageGallery (@firefly/image-gallery) for what something looks like, and DataChart (@firefly/data-chart) for numbers that compare or change. Each copies its content from a tool result in the same turn; the client re-validates every field.',
            examples: [
                recipe(
                    'knowledge card',
                    'KnowledgeCard(title, subtitle?, image?, facts?, source?): a picture left, the name (linking to source) and up to eight facts right. At a phone width the picture stacks on top.',
                    'knowledge',
                ),
                demo('with a logo', 'A square logo is cropped to the same 4:3 frame.', 'knowledgeToken'),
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
            ],
        },
        {
            slug: 'openui-recipes',
            title: 'Recipes',
            description:
                'Whole replies as the agent writes them: prose with one or more openui-lang programs between paragraphs, combining layout, data, lists, actions and cards. Use them as the reference for what a good answer looks like.',
            examples: [
                recipe(
                    'token deep-dive',
                    'A Card with headline Stats, a Divider, a KeyValue of details and two Links.',
                    'recipeToken',
                ),
                recipe('how-to', 'A Timeline of steps, then a primary Link to start.', 'recipeBridge'),
                recipe(
                    'market mood',
                    'A Gauge for sentiment, then a ranked EntityList: two programs in one reply.',
                    'recipeSentiment',
                ),
                recipe(
                    'compare across chains',
                    'Tabs for each chain, a Collapsible for the why, then ActionChips and Sources to close the block.',
                    'recipeCompare',
                    true,
                ),
                recipe('what it looks like', 'An ImageGallery between two paragraphs.', 'gallery'),
                recipe(
                    'what is X',
                    'A KnowledgeCard between two paragraphs, the way an answer to "what is Nintendo" opens.',
                    'knowledge',
                ),
            ],
        },
    ],
};
