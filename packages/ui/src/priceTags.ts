/**
 * `<data value="1234.56">$1,234.56</data>` in assistant markdown, as a node.
 *
 * The agent quotes every amount in USD and stamps it this way so the client
 * can show it in the reader's currency. The USD text inside is the fallback
 * wherever the tag is not handled; see `inlineTags.ts` for how the pair is folded.
 */

import { createInlineTagPlugin, type MdParent } from '#/inlineTags.js';

export interface PriceNode extends MdParent {
    type: 'price';
    usd: string;
    data: { hName: 'data'; hProperties: { value: string } };
}

/** A finite USD amount, or null. */
function parseUsd(value: string): string | null {
    const trimmed = value.trim();
    return /^-?\d+(\.\d+)?$/.test(trimmed) ? trimmed : null;
}

export const remarkPriceTags = createInlineTagPlugin<PriceNode>({
    tag: 'data',
    attribute: 'value',
    parse: parseUsd,
    build: (usd, children) => ({
        type: 'price',
        usd,
        children,
        data: { hName: 'data', hProperties: { value: usd } },
    }),
});
