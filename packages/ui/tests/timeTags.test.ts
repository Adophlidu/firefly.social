import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { describe, expect, it } from 'vitest';

import { remarkTimeTags, type TimeNode } from '../src/timeTags.js';

/** The first paragraph's children after the plugin ran, as `{type, value}` pairs for easy reading. */
function inline(markdown: string): unknown[] {
    const processor = unified().use(remarkParse).use(remarkTimeTags);
    const tree = processor.runSync(processor.parse(markdown)) as { children: unknown[] };
    const first = tree.children[0] as { children?: unknown[] };
    return (first.children ?? []).map(simplify);
}

function simplify(node: unknown): unknown {
    const { type, value, dateTime, data, children } = node as {
        type: string;
        value?: string;
        dateTime?: string;
        data?: unknown;
        children?: unknown[];
    };
    return {
        type,
        ...(value !== undefined ? { value } : {}),
        ...(dateTime !== undefined ? { dateTime } : {}),
        ...(data !== undefined ? { data } : {}),
        ...(children ? { children: children.map(simplify) } : {}),
    };
}

const INSTANT = '2026-10-12T03:08:00Z';
const timeNode = (children: unknown[]): Partial<TimeNode> & { children: unknown[] } => ({
    type: 'time',
    dateTime: INSTANT,
    data: { hName: 'time', hProperties: { dateTime: INSTANT } },
    children: children as TimeNode['children'],
});

describe('remarkTimeTags', () => {
    it('folds a tag pair into a time node carrying the instant', () => {
        expect(inline(`Quote at <time datetime="${INSTANT}">03:08 UTC</time> today.`)).toEqual([
            { type: 'text', value: 'Quote at ' },
            timeNode([{ type: 'text', value: '03:08 UTC' }]),
            { type: 'text', value: ' today.' },
        ]);
    });

    it('keeps inline markup inside the tag', () => {
        expect(inline(`<time datetime="${INSTANT}">**03:08** UTC</time>`)).toEqual([
            timeNode([
                { type: 'strong', children: [{ type: 'text', value: '03:08' }] },
                { type: 'text', value: ' UTC' },
            ]),
        ]);
    });

    it('leaves the raw nodes alone when the tag is malformed, unclosed, or not a date', () => {
        expect(
            inline('<time datetime="not a date">03:08 UTC</time>').map((node) => (node as { type: string }).type),
        ).toEqual(['html', 'text', 'html']);
        expect(inline(`<time datetime="${INSTANT}">03:08 UTC`).map((node) => (node as { type: string }).type)).toEqual([
            'html',
            'text',
        ]);
        expect(inline('<time>03:08 UTC</time>').map((node) => (node as { type: string }).type)).toEqual([
            'html',
            'text',
            'html',
        ]);
    });

    it('works inside list items', () => {
        const processor = unified().use(remarkParse).use(remarkTimeTags);
        const tree = processor.runSync(processor.parse(`- at <time datetime="${INSTANT}">03:08 UTC</time>`)) as {
            children: unknown[];
        };
        const paragraph = (tree.children[0] as { children: Array<{ children: Array<{ children: unknown[] }> }> })
            .children[0]!.children[0]!;
        expect(paragraph.children.map(simplify)).toEqual([
            { type: 'text', value: 'at ' },
            timeNode([{ type: 'text', value: '03:08 UTC' }]),
        ]);
    });
});
