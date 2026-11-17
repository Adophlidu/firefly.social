'use client';

import { cn } from '@dimensiondev/utils/cn';
import { createContext, type ReactNode, useContext } from 'react';
import { z } from 'zod/v4';

import { openUiCards } from '#/openui/cards.js';
import { createLibrary, defineComponent } from '#/openui/reactLang.js';

/**
 * What the model may compose inside an OpenUI block: layout nodes and the
 * domain cards. Layout names and props follow ChatKit widgets (`Box`, `Row`,
 * `Col`, `Title`, `Text`, `Caption`) so the vocabulary is a published one.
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
const WEIGHT: Record<string, string> = {
    normal: 'font-normal',
    medium: 'font-medium',
    semibold: 'font-semibold',
};
const TEXT_COLOR: Record<string, string> = { primary: 'text-main', secondary: 'text-second' };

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
                'text-main tabular-nums',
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
                'leading-6',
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
    description: 'One small secondary line under a Title or Text: the breakdown, unit or qualifier. Plain text.',
    props: z.object({
        value: z.string(),
        textAlign: ALIGN.optional(),
    }),
    component: ({ props }) => (
        <div className={cn('text-second text-sm leading-5', lookup(TEXT_ALIGN, props.textAlign, 'start'))}>
            {props.value}
        </div>
    ),
});

/**
 * The `children` unions below stop a Row inside a Row, but only for inline
 * arguments: through references a program can nest containers as deep as it
 * likes. Past this depth a container draws nothing.
 */
const MAX_CONTAINER_DEPTH = 4;
const ContainerDepthContext = createContext(0);

function Container({ className, children }: { className: string; children: ReactNode }) {
    const depth = useContext(ContainerDepthContext);
    if (depth >= MAX_CONTAINER_DEPTH) return null;
    return (
        <ContainerDepthContext.Provider value={depth + 1}>
            <div className={className}>{children}</div>
        </ContainerDepthContext.Provider>
    );
}

const cardRefs = openUiCards.map((card) => card.ref);
const leafRefs = [Title.ref, Text.ref, Caption.ref, ...cardRefs] as const;

const Col = defineComponent({
    name: 'Col',
    description: 'Stacks its children vertically inside a Row: one column of a side-by-side comparison.',
    props: z.object({
        children: z.array(z.union(leafRefs)),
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
        'Places its children side by side in equal columns, wrapping on narrow screens. Use it to compare 2 or 3 values or cards.',
    props: z.object({
        children: z.array(z.union([...leafRefs, Col.ref])),
        align: ALIGN.optional(),
    }),
    component: ({ props, renderNode }) => (
        <Container
            className={cn(
                'flex w-full flex-row flex-wrap gap-x-6 gap-y-3 [&>*]:min-w-0 [&>*]:flex-1 [&>*]:basis-40',
                // A card is unreadable at the width a number is fine at: on a phone two cards stack instead.
                '[&>*:has([data-openui-card])]:basis-64 [&>[data-openui-card]]:basis-64',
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
        children: z.array(z.union([...leafRefs, Row.ref, Col.ref])),
        align: ALIGN.optional(),
    }),
    component: ({ props, renderNode }) => (
        // Cards bring their own `my-4`; inside a block the gap spaces them instead.
        <Container className={cn('my-4 flex flex-col gap-2 [&_.my-4]:my-0', lookup(ITEMS_ALIGN, props.align, 'start'))}>
            {renderNode(props.children)}
        </Container>
    ),
});

/** Create at module scope: OpenUI memoizes its parser by library identity. */
export const fireflyOpenUiLibrary = createLibrary({
    id: 'firefly-chat',
    root: 'Box',
    components: [Box, Row, Col, Title, Text, Caption, ...openUiCards],
    componentGroups: [
        { name: 'Layout', components: ['Box', 'Row', 'Col', 'Title', 'Text', 'Caption'] },
        {
            name: 'Cards',
            components: openUiCards.map((card) => card.name),
            notes: ['Pass only the arguments listed, each copied from a tool result.'],
        },
    ],
});
