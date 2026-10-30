import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { describe, expect, it } from 'vitest';

import { remarkPriceTags } from '../src/priceTags.js';

function inline(markdown: string): Array<{ type: string; usd?: string; data?: unknown; children?: unknown[] }> {
    const processor = unified().use(remarkParse).use(remarkPriceTags);
    const tree = processor.runSync(processor.parse(markdown)) as { children: Array<{ children?: unknown[] }> };
    return (tree.children[0]!.children ?? []) as Array<{ type: string }>;
}

describe('remarkPriceTags', () => {
    it('folds a tag pair into a price node carrying the USD amount', () => {
        const nodes = inline('ETH trades at <data value="3512.4">$3,512.40</data> now.');
        expect(nodes.map((node) => node.type)).toEqual(['text', 'price', 'text']);
        expect(nodes[1]).toMatchObject({
            usd: '3512.4',
            data: { hName: 'data', hProperties: { value: '3512.4' } },
            children: [{ type: 'text', value: '$3,512.40' }],
        });
    });

    it('leaves the raw nodes alone when the value is not a plain number', () => {
        expect(inline('<data value="$3,512">$3,512</data>').map((node) => node.type)).toEqual(['html', 'text', 'html']);
        expect(inline('<data value="1e9">$1B</data>').map((node) => node.type)).toEqual(['html', 'text', 'html']);
    });
});
