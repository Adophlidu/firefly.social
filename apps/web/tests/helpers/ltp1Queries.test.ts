import { describe, expect, test } from 'vitest';

import { ltp1AssetDigestTag, ltp1PerpsEntityTag } from '#/helpers/ltp1.js';
import { ltp1PolymarketEventEntityTag } from '#/helpers/ltp1Producers.js';
import {
    LTP1_TAKES_FILTER,
    type Ltp1TagsFilter,
    ltp1PerpsQueryFilter,
    ltp1PolymarketEventQueryFilter,
    ltp1TokenQueryFilter,
} from '#/helpers/ltp1Queries.js';

/** Spec §2: exactly one mode, 1–10 values. */
function expectValidFilter(filter: Ltp1TagsFilter) {
    const values = 'all' in filter ? filter.all : filter.oneOf;
    expect(Object.keys(filter)).toHaveLength(1);
    expect(values.length).toBeGreaterThanOrEqual(1);
    expect(values.length).toBeLessThanOrEqual(10);
}

describe('LTP-1 query filters', () => {
    test('Takes: any of the six context type tags (spec §4)', () => {
        expect(LTP1_TAKES_FILTER).toEqual({
            oneOf: [
                'ltp1/type/polymarket-market',
                'ltp1/type/polymarket-trade',
                'ltp1/type/token-swap',
                'ltp1/type/hyperliquid-perp-market',
                'ltp1/type/hyperliquid-perp-trade',
                'ltp1/type/onchain-asset',
            ],
        });
        expectValidFilter(LTP1_TAKES_FILTER);
    });

    test('Polymarket event: entity tag of polymarket:event:<id> OR the legacy lpt1 item tag', async () => {
        const entityTag = await ltp1PolymarketEventEntityTag('31552');
        const filter = ltp1PolymarketEventQueryFilter(entityTag, 'presidential-election-winner-2028');
        expect(filter).toEqual({
            oneOf: ['ltp1/entity/gbqlsexqzmehmy3fjmjzvb6k5vorv6kr', 'lpt1/item/presidential-election-winner-2028'],
        });
        expectValidFilter(filter);
    });

    test('Polymarket event without a canonical id falls back to the legacy all-of query', () => {
        expect(ltp1PolymarketEventQueryFilter(null, 'fifwc-arg-egy-2026-07-07')).toEqual({
            all: ['lpt1/topic/polymarket/event', 'lpt1/source/polymarket', 'lpt1/item/fifwc-arg-egy-2026-07-07'],
        });
    });

    test('perps: web digest OR the raw coin tag Android writes', async () => {
        const digest = await ltp1PerpsEntityTag(0);
        const filter = ltp1PerpsQueryFilter(digest, 'BTC');
        expect(filter).toEqual({ oneOf: ['ltp1/entity/xzittrbuu6hab2ym4tnyxoxwtwdmy4an', 'ltp1/entity/BTC'] });
        expectValidFilter(filter);
    });

    test('perps: a HIP-3 coin (`:` breaks the Lens tsquery) queries the digest only', async () => {
        const digest = await ltp1PerpsEntityTag(110000);
        expect(ltp1PerpsQueryFilter(digest, 'xyz:XYZ100')).toEqual({ oneOf: [digest] });
    });

    test('token: asset commentary and swaps on either side share one digest (§8.9.15 USDC)', async () => {
        const tag = await ltp1AssetDigestTag('eip155:1/erc20:0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48');
        const filter = ltp1TokenQueryFilter(tag);
        expect(filter).toEqual({
            oneOf: [
                'ltp1/asset/tgn3suithzdny6ep4kc7rum3tl7giaek',
                'ltp1/fromAsset/tgn3suithzdny6ep4kc7rum3tl7giaek',
                'ltp1/toAsset/tgn3suithzdny6ep4kc7rum3tl7giaek',
            ],
        });
        expectValidFilter(filter);
        expect(() => ltp1TokenQueryFilter('ltp1/entity/abc')).toThrow();
    });
});
