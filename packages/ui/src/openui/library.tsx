'use client';

import { cn } from '@dimensiondev/utils/cn';
import { createContext, type ReactNode, useContext } from 'react';
import { z } from 'zod/v4';

import { InsideLayoutCardContext } from '#/openui/cardBudget.js';
import { openUiCards } from '#/openui/cards.js';
import { Divider, Gauge, Link, Timeline, TimelineItem } from '#/openui/layoutExtras.js';
import { createLibrary, defineComponent } from '#/openui/reactLang.js';

/**
 * What the model may compose inside an OpenUI block: layout nodes and the
 * domain cards. Layout names and props follow ChatKit widgets (`Box`, `Row`,
 * `Col`, `Title`, `Text`, `Caption`, `Card`, `Badge`) so the vocabulary is a published one;
 * `KeyValue`, `Timeline`, `Gauge`, `Divider` and `Link` are ours (see `layoutExtras.tsx`).
 * Arguments are positional in OpenUI Lang: the order of the keys in each
 * `props` object is the wire order, so append new props at the end and never
 * reorder.
 *
 * A prop can arrive half-streamed (`"2x"` on its way to `"2xl"`), so every
 * enum is read through a lookup with a default instead of being trusted.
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
const BADGE_COLOR: Record<string, string> = {
    neutral: 'bg-bg text-second',
    success: 'bg-success/10 text-success',
    danger: 'bg-danger/10 text-danger',
    warning: 'bg-warn/10 text-warn',
};
const BAR_COLOR: Record<string, string> = {
    neutral: 'bg-main',
    success: 'bg-success',
    danger: 'bg-danger',
    warning: 'bg-warn',
};
const TONE = z.enum(['neutral', 'success', 'danger', 'warning']);

function lookup(table: Record<string, string>, key: string | undefined, fallback: string): string {
    return (key === undefined ? undefined : table[key]) ?? table[fallback] ?? '';
}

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
    }),
    component: ({ props }) => (
        <div
            className={cn(
                'text-second max-w-full break-words',
                lookup(CAPTION_SIZE, props.size, 'sm'),
                lookup(TEXT_ALIGN, props.textAlign, 'start'),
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
                lookup(BADGE_COLOR, props.color, 'neutral'),
            )}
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
    component: ({ props }) => {
        const percent = clampPercent(props.value);
        return (
            <div className="flex w-full min-w-0 flex-col gap-1">
                <div className="flex items-baseline justify-between gap-3 text-sm leading-5">
                    <span className="text-main min-w-0 truncate">{props.label}</span>
                    <span className="text-main shrink-0 font-semibold tabular-nums">
                        {Math.round(percent * 10) / 10}%
                    </span>
                </div>
                <div className="bg-bg h-1.5 w-full overflow-hidden rounded-full">
                    <div
                        className={cn('h-full rounded-full', lookup(BAR_COLOR, props.color, 'neutral'))}
                        style={{ width: `${percent}%` }}
                    />
                </div>
            </div>
        );
    },
});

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
        'One labelled figure inside Stats: a short label, its value, and optionally how it changed. `change` is another quantity than the value, such as "+2.8% 24h" under a price: never the value again, never the word up or down. `trend` colours the change: up is green, down is red.',
    props: z.object({
        label: z.string(),
        value: z.string(),
        change: z.string().optional(),
        trend: z.enum(['up', 'down', 'neutral']).optional(),
    }),
    component: ({ props }) => {
        const { change, trend } = statChange(props);
        return (
            <div className="flex min-w-0 flex-col">
                <span className="text-second truncate text-xs leading-5">{props.label}</span>
                {/* A long figure wraps inside its column instead of running over the next one. */}
                <span className="text-main break-words text-base font-semibold tabular-nums leading-6">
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

const VALUE_COLOR: Record<string, string> = {
    neutral: 'text-main',
    success: 'text-success',
    danger: 'text-danger',
    warning: 'text-warn',
};

const KeyValueItem = defineComponent({
    name: 'KeyValueItem',
    description:
        'One row of a KeyValue list: a short label and its value, both plain text. `color` tints the value when it is a verdict: success is good, danger is bad, warning needs care.',
    props: z.object({
        label: z.string(),
        value: z.string(),
        color: TONE.optional(),
    }),
    component: ({ props }) => (
        <div className="border-main/10 flex min-w-0 items-baseline justify-between gap-4 border-b py-2 text-sm leading-5 last:border-b-0">
            <dt className="text-second shrink-0">{props.label}</dt>
            {/* A contract address has no break point of its own. */}
            <dd
                className={cn(
                    'min-w-0 break-all text-end font-medium tabular-nums',
                    lookup(VALUE_COLOR, props.color, 'neutral'),
                )}
            >
                {props.value}
            </dd>
        </div>
    ),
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
const textRefs = [Title.ref, Text.ref, Caption.ref, Badge.ref, Progress.ref, Link.ref] as const;
const leafRefs = [...textRefs, ...cardRefs] as const;
/** Full-width blocks: they stack in a Box, Card or Col but never sit side by side, except a Gauge. */
const blockRefs = [Stats.ref, KeyValue.ref, Timeline.ref, Gauge.ref, Divider.ref] as const;

const Card = defineComponent({
    name: 'Card',
    description:
        'A bordered surface that groups a few layout nodes into one unit: a title, a line of Stats, a Badge. Holds layout nodes only, never an entity card. Put two in a Row to compare two things.',
    props: z.object({
        children: z.array(z.union([...textRefs, ...blockRefs])),
    }),
    component: ({ props, renderNode }) => (
        // `data-openui-card`: a Row gives it a card's minimum width, not a number's.
        <Container
            data-openui-card
            className="border-line bg-lightBg flex w-full min-w-0 flex-col gap-2 rounded-2xl border p-4"
        >
            <InsideLayoutCardContext.Provider value>{renderNode(props.children)}</InsideLayoutCardContext.Provider>
        </Container>
    ),
});

const Col = defineComponent({
    name: 'Col',
    description: 'Stacks its children vertically inside a Row: one column of a side-by-side comparison.',
    props: z.object({
        children: z.array(z.union([...leafRefs, ...blockRefs])),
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

const Box = defineComponent({
    name: 'Box',
    description: 'The root of every block. Stacks its children vertically; `align` places them on the horizontal axis.',
    props: z.object({
        children: z.array(z.union([...leafRefs, ...blockRefs, Card.ref, Row.ref, Col.ref])),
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
