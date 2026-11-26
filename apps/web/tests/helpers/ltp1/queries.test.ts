import { describe, expect, test } from 'vitest';

import { ltp1PerpsEntityTag } from '#/helpers/ltp1/producers/perps.js';
import { ltp1PolymarketEventEntityTag } from '#/helpers/ltp1/producers/polymarket.js';
import { ltp1AssetDigestTag } from '#/helpers/ltp1/protocol.js';
import {
    LTP1_TAKES_FILTER,
    ltp1PerpsQueryFilter,
    ltp1PolymarketEventQueryFilter,
    type Ltp1TagsFilter,
    ltp1TokenQueryFilter,
    ltp1TokenSymbolQueryFilter,
} from '#/helpers/ltp1/queries.js';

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
        expect(
            ltp1PolymarketEventQueryFilter(
                'ltp1/entity/gbqlsexqzmehmy3fjmjzvb6k5vorv6kr',
                'fed-decision-in-december-20260729232808632',
            ),
        ).toEqual({ oneOf: ['ltp1/entity/gbqlsexqzmehmy3fjmjzvb6k5vorv6kr'] });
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

    test('multi-chain token: symbol labels of asset and swap Takes plus the publishing asset digest, in one query', async () => {
        const tag = await ltp1AssetDigestTag('eip155:1/slip44:60');
        const filter = ltp1TokenSymbolQueryFilter('ETH', tag);
        expect(filter).toEqual({
            oneOf: [
                'ltp1/ticker/eth',
                'ltp1/fromAsset/symbol/eth',
                'ltp1/toAsset/symbol/eth',
                'ltp1/asset/5paurb32b6ust5hvniypcqxjuuhpoukk',
                'ltp1/fromAsset/5paurb32b6ust5hvniypcqxjuuhpoukk',
                'ltp1/toAsset/5paurb32b6ust5hvniypcqxjuuhpoukk',
            ],
        });
        expectValidFilter(filter);
    });

    test("multi-chain token: web's and Android's slugs both, never a value that breaks the Lens tsquery", async () => {
        const tag = await ltp1AssetDigestTag('eip155:1/slip44:60');
        const dotted = ltp1TokenSymbolQueryFilter('USDC.e', tag);
        expect('oneOf' in dotted && dotted.oneOf.slice(0, 6)).toEqual([
            'ltp1/ticker/usdc.e',
            'ltp1/ticker/usdc-e',
            'ltp1/fromAsset/symbol/usdc.e',
            'ltp1/fromAsset/symbol/usdc-e',
            'ltp1/toAsset/symbol/usdc.e',
            'ltp1/toAsset/symbol/usdc-e',
        ]);
        expectValidFilter(dotted);

        const operators = ltp1TokenSymbolQueryFilter('A&B', tag);
        expect('oneOf' in operators && operators.oneOf.filter((value) => !value.includes('5paurb'))).toEqual([
            'ltp1/ticker/a-b',
            'ltp1/fromAsset/symbol/a-b',
            'ltp1/toAsset/symbol/a-b',
        ]);
        // A symbol with nothing slug-able still queries the digest.
        expect(ltp1TokenSymbolQueryFilter('  ', tag)).toEqual(ltp1TokenQueryFilter(tag));
    });
});
