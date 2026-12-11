'use client';

import { cn } from '@dimensiondev/utils/cn';
import { useLingui } from '@lingui/react/macro';
import { createContext, type ReactNode, useContext, useId } from 'react';
import { z } from 'zod/v4';

import { CopyTextButton } from '#/CopyTextButton.js';
import { InsideLayoutCardContext } from '#/openui/cardBudget.js';
import { openUiCards } from '#/openui/cards.js';
import { Callout, List, ListItem, Range, Stack, Table } from '#/openui/layoutBlocks.js';
import {
    BarList,
    Checklist,
    CopyBlock,
    Countdown,
    seriesTrend,
    Sparkline,
    sparklinePoints,
} from '#/openui/layoutData.js';
import { carouselCards, OpenUiCarousel, Quote, TagGroup } from '#/openui/layoutEditorial.js';
import { Divider, Gauge, Link, Timeline, TimelineItem } from '#/openui/layoutExtras.js';
import { ActionChips, OpenUiCollapsible, OpenUiTabs, Source, Sources, tabItemsOf } from '#/openui/layoutInteractive.js';
import { createLibrary, defineComponent } from '#/openui/reactLang.js';
import { lookup, TONE, toneClass } from '#/openui/tone.js';

/**
 * What the model may compose inside an OpenUI block: layout nodes and the
 * domain cards. Layout names and props follow ChatKit widgets (`Box`, `Row`,
 * `Col`, `Title`, `Text`, `Caption`, `Card`, `Badge`) so the vocabulary is a published one;
 * `KeyValue`, `Timeline`, `Gauge`, `Divider` and `Link` are ours (see `layoutExtras.tsx`), and so are
 * `List`, `Callout`, `Table`, `Stack` and `Range` (see `layoutBlocks.tsx`), and so are `Tabs`, `Collapsible`,
 * `ActionChips` and `Sources` (see `layoutInteractive.tsx`), and `BarList`, `Countdown`, `Checklist` and
 * `CopyBlock` (see `layoutData.tsx`), and `Quote`, `TagGroup` and `Carousel` (see `layoutEditorial.tsx`).
 * Arguments are positional in OpenUI Lang: the order of the keys in each
 * `props` object is the wire order, so append new props at the end and never
 * reorder.
 *
 * A prop can arrive half-streamed (`"2x"` on its way to `"2xl"`), so every
 * enum is read through a lookup with a default instead of being trusted
 * (`lookup` and `toneClass` in `tone.ts`).
 */

const ALIGN = z.enum(['start', 'center', 'end']);

const ITEMS_ALIGN: Record<string, string> = { start: 'items-start', center: 'items-center', end: 'items-end' };
const TEXT_ALIGN: Record<string, string> = { start: 'text-start', center: 'text-center', end: 'text-end' };
const TITLE_SIZE: Record<string, string> = {
    md: 'text-lg leading-6',
    lg: 'text-xl leading-7',
    xl: 'text-2xl leading-8',
    '2xl': 'text-[32px] leading-10',
};
const CAPTION_SIZE: Record<string, string> = { xs: 'text-xs leading-4', sm: 'text-sm leading-5' };
const WEIGHT: Record<string, string> = {
    normal: 'font-normal',
    medium: 'font-medium',
    semibold: 'font-semibold',
};
const TEXT_COLOR: Record<string, string> = { primary: 'text-main', secondary: 'text-second' };
const TREND_COLOR: Record<string, string> = { up: 'text-success', down: 'text-danger', neutral: 'text-second' };

const Title = defineComponent({
    name: 'Title',
    description:
        'The headline of a block: the one number or short phrase that answers the question. Keep it under 20 characters.',
    props: z.object({
        value: z.string(),
        size: z.enum(['md', 'lg', 'xl', '2xl']).optional(),
        weight: z.enum(['normal', 'medium', 'semibold']).optional(),
        textAlign: ALIGN.optional(),
    }),
    component: ({ props }) => (
        <div
            className={cn(
                'text-main max-w-full break-words tabular-nums',
                lookup(TITLE_SIZE, props.size, 'xl'),
                lookup(WEIGHT, props.weight, 'semibold'),
                lookup(TEXT_ALIGN, props.textAlign, 'start'),
            )}
        >
            {props.value}
        </div>
    ),
});

const Text = defineComponent({
    name: 'Text',
    description: 'One line of body text inside a block, such as a label next to a value. Plain text, no markdown.',
    props: z.object({
        value: z.string(),
        weight: z.enum(['normal', 'medium', 'semibold']).optional(),
        color: z.enum(['primary', 'secondary']).optional(),
        textAlign: ALIGN.optional(),
    }),
    component: ({ props }) => (
        <div
            className={cn(
                // A contract address or a URL has no break point of its own.
                'max-w-full break-words leading-6',
                lookup(WEIGHT, props.weight, 'normal'),
                lookup(TEXT_COLOR, props.color, 'primary'),
                lookup(TEXT_ALIGN, props.textAlign, 'start'),
            )}
        >
            {props.value}
        </div>
    ),
});

const Caption = defineComponent({
    name: 'Caption',
    description:
        'One small secondary line under a Title or Text: the breakdown, unit or qualifier. Plain text. Use size "xs" for metadata such as the data source or an as-of date.',
    props: z.object({
        value: z.string(),
        textAlign: ALIGN.optional(),
        size: z.enum(['xs', 'sm']).optional(),
        tone: TONE.optional(),
    }),
    component: ({ props }) => (
        <div
            className={cn(
                'max-w-full break-words',
                lookup(CAPTION_SIZE, props.size, 'sm'),
                lookup(TEXT_ALIGN, props.textAlign, 'start'),
                toneClass(props.tone, 'label'),
            )}
        >
            {props.value}
        </div>
    ),
});

const Badge = defineComponent({
    name: 'Badge',
    description:
        'A small coloured tag for a status or a verdict of one to three words, such as "Bullish", "High risk" or "Settled". Colour carries meaning: success is good, danger is bad, warning needs care.',
    props: z.object({
        label: z.string(),
        color: TONE.optional(),
    }),
    component: ({ props }) => (
        <span
            className={cn(
                'inline-flex w-fit max-w-full items-center truncate rounded-full px-2.5 text-xs font-semibold leading-6',
                toneClass(props.color, 'soft'),
            )}
            title={props.label}
        >
            {props.label}
        </span>
    ),
});

/** A half-streamed or invented value never draws a bar outside its track. */
function clampPercent(value: unknown): number {
    const n = typeof value === 'number' ? value : Number(value);
    return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 0;
}

const Progress = defineComponent({
    name: 'Progress',
    description:
        'A bar for one share or probability from 0 to 100, with its label on the left and the percentage on the right: a market share, the odds of an outcome, how far along something is.',
    props: z.object({
        value: z.number(),
        label: z.string().optional(),
        color: TONE.optional(),
    }),
    component: ({ props }) => <ProgressBar value={props.value} label={props.label} color={props.color} />,
});

function ProgressBar({ value, label, color }: { value: number; label?: string; color?: string }) {
    const { i18n } = useLingui();
    const labelId = useId();
    const percent = clampPercent(value);
    const formatted = new Intl.NumberFormat(i18n.locale, { style: 'percent', maximumFractionDigits: 1 }).format(
        percent / 100,
    );
    const hasLabel = typeof label === 'string' && label.length > 0;

    return (
        <div className="flex w-full min-w-0 flex-col gap-1">
            <div className="flex items-baseline justify-between gap-3 text-sm leading-5">
                <span id={labelId} className="text-main min-w-0 truncate" title={hasLabel ? label : undefined}>
                    {label}
                </span>
                <span className="text-main shrink-0 font-semibold tabular-nums">{formatted}</span>
            </div>
            <div
                role="progressbar"
                aria-valuenow={percent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuetext={formatted}
                aria-labelledby={hasLabel ? labelId : undefined}
                className="bg-bg h-1.5 w-full overflow-hidden rounded-full"
            >
                <div
                    className={cn('h-full rounded-full', toneClass(color, 'solid'))}
                    style={{ width: `${percent}%` }}
                />
            </div>
        </div>
    );
}

const TRENDS = new Set(['up', 'down', 'neutral']);

/**
 * What to print under a Stat's value. The model sometimes writes the trend
 * word in the `change` slot, or repeats the value there: neither is a change.
 */
function statChange(props: { value: string; change?: string; trend?: string }): { change?: string; trend?: string } {
    const change = props.change?.trim();
    if (!change || change === props.value.trim()) return { trend: props.trend };
    if (TRENDS.has(change.toLowerCase())) return { trend: props.trend ?? change.toLowerCase() };
    return { change, trend: props.trend };
}

const Stat = defineComponent({
    name: 'Stat',
    description:
        'One labelled figure inside Stats: a short label, its value, and optionally how it changed. `change` is another quantity than the value, such as "+2.8% 24h" under a price: never the value again, never the word up or down. `trend` colours the change: up is green, down is red. `points` is the recent series behind the value, oldest first, drawn as a small line next to it (7 to 30 numbers from a tool result). `from` is the earlier value when the figure is a before and after, such as "$1.2M" for last week, shown as "$1.2M → value".',
    props: z.object({
        label: z.string(),
        value: z.string(),
        change: z.string().optional(),
        trend: z.enum(['up', 'down', 'neutral']).optional(),
        points: z.array(z.number()).optional(),
        from: z.string().optional(),
    }),
    component: ({ props }) => {
        const { change, trend } = statChange(props);
        const points = sparklinePoints(props.points);
        // Without a trend the line takes its colour from where the series went.
        const lineTrend = trend ?? seriesTrend(points);
        const from =
            typeof props.from === 'string' && props.from.trim() && props.from.trim() !== props.value.trim()
                ? props.from.trim()
                : undefined;
        return (
            <div className="flex min-w-0 flex-col">
                <span className="text-second truncate text-xs leading-5" title={props.label}>
                    {props.label}
                </span>
                {/* A long figure wraps inside its column instead of running over the next one. */}
                <span className="text-main break-words text-base font-semibold tabular-nums leading-6">
                    {from ? <span className="text-second font-normal">{from} → </span> : null}
                    {props.value}
                </span>
                {change ? (
                    <span
                        className={cn(
                            'break-words text-xs tabular-nums leading-5',
                            lookup(TREND_COLOR, trend, 'neutral'),
                        )}
                    >
                        {change}
                    </span>
                ) : null}
                {/* Its own line: beside the value it would squeeze a figure in a narrow column. */}
                <Sparkline points={points} className={cn('mt-1', lookup(TREND_COLOR, lineTrend, 'neutral'))} />
            </div>
        );
    },
});

const Stats = defineComponent({
    name: 'Stats',
    description:
        'A row of 2 to 4 Stat figures in equal columns, wrapping on narrow screens. Use it for the handful of numbers that describe one thing: market cap, volume, the 24h range.',
    props: z.object({
        items: z.array(Stat.ref),
    }),
    component: ({ props, renderNode }) => (
        // Narrower than a Row's columns: three figures still share a line on a phone.
        <div className="flex w-full flex-row flex-wrap gap-x-4 gap-y-3 [&>*]:min-w-0 [&>*]:flex-1 [&>*]:basis-20">
            {renderNode(props.items)}
        </div>
    ),
});

/** Past this many characters a value drops under its label instead of squeezing into a narrow column. */
const LONG_VALUE_LENGTH = 24;

/**
 * Formats an address or hash as a short form like "0x1234…abcd" when it looks
 * like an Ethereum address or transaction hash. Otherwise returns the original value.
 */
function formatShortAddress(value: string): string {
    const trimmed = value.trim();
    if (!/^0x[0-9a-fA-F]{40,}$/.test(trimmed)) return value;
    return `${trimmed.slice(0, 6)}…${trimmed.slice(-4)}`;
}

const KeyValueItem = defineComponent({
    name: 'KeyValueItem',
    description:
        'One row of a KeyValue list: a short label and its value, both plain text. `color` tints the value when it is a verdict: success is good, danger is bad, warning needs care. Set `copy` to true for a value the reader will paste somewhere, such as a contract address or a transaction hash: the row gets a copy button and the value stays text. Set `shortAddress` to true to display addresses and hashes in short form like "0x1234…abcd"; the full value stays in the title tooltip and the copy button.',
    props: z.object({
        label: z.string(),
        value: z.string(),
        color: TONE.optional(),
        copy: z.boolean().optional(),
        shortAddress: z.boolean().optional(),
    }),
    component: ({ props }) => {
        const value = typeof props.value === 'string' ? props.value : '';
        const displayValue = props.shortAddress === true ? formatShortAddress(value) : value;
        const long = value.length > LONG_VALUE_LENGTH;
        return (
            <div
                className={cn(
                    'border-main/10 flex min-w-0 border-b py-2 text-sm leading-5 last:border-b-0',
                    long ? 'flex-col gap-0.5' : 'items-baseline justify-between gap-4',
                )}
            >
                <dt className="text-second min-w-0 break-words">{props.label}</dt>
                <dd
                    className={cn(
                        'm-0 flex min-w-0 items-start gap-1 font-medium tabular-nums',
                        long ? 'justify-start' : 'justify-end',
                    )}
                >
                    {/* Words wrap between words; a contract address, which has no break point, wraps anywhere. */}
                    <span
                        className={cn(
                            'min-w-0 break-words [overflow-wrap:anywhere]',
                            long ? 'text-start' : 'text-end',
                            toneClass(props.color, 'text'),
                        )}
                        title={props.shortAddress === true && displayValue !== value ? value : undefined}
                    >
                        {displayValue}
                    </span>
                    {props.copy === true && value ? <CopyTextButton text={value} className="shrink-0" /> : null}
                </dd>
            </div>
        );
    },
});

const KeyValue = defineComponent({
    name: 'KeyValue',
    description:
        'A vertical list of labelled facts about one thing: contract address, launch date, holders, audit status. Use it for 4 to 12 details; for 2 to 4 headline numbers use Stats.',
    props: z.object({
        items: z.array(KeyValueItem.ref),
    }),
    component: ({ props, renderNode }) => (
        <dl className="m-0 flex w-full min-w-0 flex-col">{renderNode(props.items)}</dl>
    ),
});

/**
 * The `children` unions below stop a Row inside a Row, but only for inline
 * arguments: through references a program can nest containers as deep as it
 * likes. Past this depth a container draws nothing.
 */
const MAX_CONTAINER_DEPTH = 4;
type DataAttributes = { [K in `data-${string}`]?: boolean | string };
const ContainerDepthContext = createContext(0);

function Container({ className, children, ...rest }: { className: string; children: ReactNode } & DataAttributes) {
    const depth = useContext(ContainerDepthContext);
    if (depth >= MAX_CONTAINER_DEPTH) return null;
    return (
        <ContainerDepthContext.Provider value={depth + 1}>
            <div {...rest} className={className}>
                {children}
            </div>
        </ContainerDepthContext.Provider>
    );
}

const cardRefs = openUiCards.map((card) => card.ref);
/** Leaves that may also sit side by side in a Row. */
const textRefs = [Title.ref, Text.ref, Caption.ref, Badge.ref, Progress.ref, Stack.ref, Range.ref, Link.ref] as const;
const leafRefs = [...textRefs, ...cardRefs] as const;
/** Full-width blocks: they stack in a Box, Card or Col but never sit side by side, except a Gauge. */
const blockRefs = [
    Stats.ref,
    KeyValue.ref,
    Timeline.ref,
    List.ref,
    Callout.ref,
    Table.ref,
    Gauge.ref,
    Divider.ref,
    ActionChips.ref,
    Sources.ref,
    BarList.ref,
    Countdown.ref,
    Checklist.ref,
    CopyBlock.ref,
    Quote.ref,
    TagGroup.ref,
] as const;

const Collapsible = defineComponent({
    name: 'Collapsible',
    description:
        'A titled section that starts folded: the reader opens it for detail most do not need first, such as the calculation behind a number, the full risk terms or the on-chain evidence. `title` says what is inside. Set `open` to true only when the detail matters as much as the summary. Several in a row make an accordion.',
    props: z.object({
        title: z.string(),
        children: z.array(z.union([...textRefs, ...blockRefs])),
        open: z.boolean().optional(),
    }),
    component: ({ props, renderNode }) => (
        <Container className="flex w-full min-w-0">
            <OpenUiCollapsible title={typeof props.title === 'string' ? props.title : ''} open={props.open === true}>
                {renderNode(props.children)}
            </OpenUiCollapsible>
        </Container>
    ),
});

const Card = defineComponent({
    name: 'Card',
    description:
        'Groups a few layout nodes into one unit: a title, a line of Stats, a Badge. No border or fill — it sits flush with the reply. Holds layout nodes only, never an entity card. Put two in a Row to compare two things.',
    props: z.object({
        children: z.array(z.union([...textRefs, ...blockRefs, Collapsible.ref])),
    }),
    component: ({ props, renderNode }) => (
        // `data-openui-card`: a Row gives it a card's minimum width, not a number's.
        <Container data-openui-card className="flex w-full min-w-0 flex-col gap-2">
            <InsideLayoutCardContext.Provider value>{renderNode(props.children)}</InsideLayoutCardContext.Provider>
        </Container>
    ),
});

const Col = defineComponent({
    name: 'Col',
    description: 'Stacks its children vertically inside a Row: one column of a side-by-side comparison.',
    props: z.object({
        children: z.array(z.union([...leafRefs, ...blockRefs, Collapsible.ref])),
        align: ALIGN.optional(),
    }),
    component: ({ props, renderNode }) => (
        <Container className={cn('flex min-w-0 flex-col gap-1', lookup(ITEMS_ALIGN, props.align, 'start'))}>
            {renderNode(props.children)}
        </Container>
    ),
});

const Row = defineComponent({
    name: 'Row',
    description:
        'Places its children side by side in equal columns, wrapping on narrow screens. Use it to compare 2 or 3 values, or 2 cards: a third card does not fit on the line.',
    props: z.object({
        children: z.array(z.union([...leafRefs, Stats.ref, Gauge.ref, Card.ref, Col.ref])),
        align: ALIGN.optional(),
    }),
    component: ({ props, renderNode }) => (
        <Container
            className={cn(
                'flex w-full flex-row flex-wrap gap-x-6 gap-y-3 [&>*]:min-w-0 [&>*]:flex-1 [&>*]:basis-40',
                // A card is unreadable at the width a number is fine at: on a phone two cards stack instead.
                '[&>*:has([data-openui-card])]:basis-64',
                // A row of cards is a grid, not a wrapping flex line: a card pushed to the next line
                // keeps the width of the ones above it instead of stretching across the reply.
                '[&:has(>[data-openui-card])]:grid',
                '[&:has(>[data-openui-card])]:grid-cols-[repeat(auto-fit,minmax(min(16rem,100%),1fr))]',
                // Cards side by side share one height whatever `align` says, and sit as far
                // apart as the cards a Box stacks.
                '[&:has(>[data-openui-card])]:gap-2 [&>[data-openui-card]]:self-stretch',
                lookup(ITEMS_ALIGN, props.align, 'start'),
            )}
        >
            {renderNode(props.children)}
        </Container>
    ),
});

const Carousel = defineComponent({
    name: 'Carousel',
    description:
        'Three to eight Cards in one line the reader scrolls sideways, the next one peeking in: several options, pools or events of the same kind, each a Card with the same few nodes. It keeps the reply short on a phone where a Row would stack them. Holds Cards only, never an entity card; use EntityList for a list of entities and a Row for two Cards.',
    props: z.object({
        children: z.array(Card.ref),
    }),
    component: ({ props, renderNode }) => (
        <Container className="flex w-full min-w-0">
            <OpenUiCarousel cards={carouselCards(props.children)} renderCard={renderNode} />
        </Container>
    ),
});

const TabItem = defineComponent({
    name: 'TabItem',
    description:
        'One view of Tabs: a label of one to three words, such as a chain name or "On-chain", and the nodes shown when it is selected.',
    props: z.object({
        label: z.string(),
        children: z.array(z.union([...leafRefs, ...blockRefs, Collapsible.ref, Card.ref, Row.ref, Carousel.ref])),
    }),
    // Drawn by Tabs, which reads its label and children; on its own it is just its children.
    component: ({ props, renderNode }) => (
        <Container className="flex w-full min-w-0 flex-col gap-2">{renderNode(props.children)}</Container>
    ),
});

const Tabs = defineComponent({
    name: 'Tabs',
    description:
        'Two to four views of the same question, one shown at a time: the same metrics on ETH, Base and Solana, or price, on-chain and sentiment views of one token. Each TabItem holds what a Box would. Use it instead of a long reply that lists every view; never for a single view.',
    props: z.object({
        children: z.array(TabItem.ref),
    }),
    component: ({ props, renderNode }) => (
        <Container className="flex w-full min-w-0">
            <OpenUiTabs items={tabItemsOf(props.children)} renderPanel={renderNode} />
        </Container>
    ),
});

const Box = defineComponent({
    name: 'Box',
    description: 'The root of every block. Stacks its children vertically; `align` places them on the horizontal axis.',
    props: z.object({
        children: z.array(
            z.union([...leafRefs, ...blockRefs, Card.ref, Row.ref, Col.ref, Collapsible.ref, Tabs.ref, Carousel.ref]),
        ),
        align: ALIGN.optional(),
    }),
    component: ({ props, renderNode }) => (
        // Cards bring their own `my-4`; inside a block the gap spaces them instead.
        <Container className={cn('my-4 flex flex-col gap-2 [&_.my-4]:my-0', lookup(ITEMS_ALIGN, props.align, 'start'))}>
            {renderNode(props.children)}
        </Container>
    ),
});

const LAYOUT_COMPONENTS = [
    Box,
    Row,
    Col,
    Title,
    Text,
    Caption,
    Card,
    Stats,
    Stat,
    KeyValue,
    KeyValueItem,
    Timeline,
    TimelineItem,
    Gauge,
    Divider,
    Link,
    Badge,
    Progress,
    List,
    ListItem,
    Callout,
    Table,
    Stack,
    Range,
    Tabs,
    TabItem,
    Collapsible,
    ActionChips,
    Sources,
    Source,
    BarList,
    Countdown,
    Checklist,
    CopyBlock,
    Quote,
    TagGroup,
    Carousel,
];
const LAYOUT_GROUP = { name: 'Layout', components: LAYOUT_COMPONENTS.map((component) => component.name) };

/** Create at module scope: OpenUI memoizes its parser by library identity. */
export const fireflyOpenUiLibrary = createLibrary({
    id: 'firefly-chat',
    root: 'Box',
    components: [...LAYOUT_COMPONENTS, ...openUiCards],
    componentGroups: [
        LAYOUT_GROUP,
        {
            name: 'Cards',
            components: openUiCards.map((card) => card.name),
            notes: ['Pass only the arguments listed, each copied from a tool result.'],
        },
    ],
});

/** Layout nodes only, for when Firefly cards are switched off: a card call is an unknown component and draws nothing. */
export const fireflyOpenUiLayoutLibrary = createLibrary({
    id: 'firefly-chat-layout',
    root: 'Box',
    components: LAYOUT_COMPONENTS,
    componentGroups: [LAYOUT_GROUP],
});
