import { createHash } from 'node:crypto';

import { describe, expect, test } from 'vitest';

import { buildOrbComposePayload, type Lpt1PositionInput } from '#/helpers/lpt1.js';
import { LTP1_CONTEXT_ATTRIBUTE_KEY, type OrbCommentMetadataPayload } from '#/helpers/ltp1.js';
import { type Ltp1CreatorIdentities, readLtp1Context } from '#/helpers/ltp1Contexts.js';
import {
    buildLtp1PerpTradePayload,
    buildLtp1PolymarketMarketPayload,
    buildLtp1PolymarketTradePayload,
    buildLtp1TokenSwapPayload,
    buildPolymarketEventCommentPayload,
    isLtp1PolymarketEventId,
    type Ltp1PerpTradeInput,
    ltp1PolymarketEventEntityTag,
    type Ltp1PolymarketEventInput,
    type Ltp1SwapAssetInput,
    type Ltp1TokenSwapInput,
} from '#/helpers/ltp1Producers.js';
import { LTP1_SPEC_EXAMPLES } from '@tests/fixtures/ltp1SpecExamples.js';

/** Spec §5.3 reference digest (node:crypto), independent of the implementation under test. */
function specDigest(kind: string, id: string): string {
    const bytes = createHash('sha256').update(`ltp1:${kind}:${id}`, 'utf8').digest().subarray(0, 20);
    const alphabet = 'abcdefghijklmnopqrstuvwxyz234567';
    let bits = 0;
    let value = 0;
    let encoded = '';
    for (const byte of bytes) {
        value = (value << 8) | byte;
        bits += 8;
        while (bits >= 5) {
            bits -= 5;
            encoded += alphabet[(value >>> bits) & 31];
        }
        value &= (1 << bits) - 1;
    }
    return encoded;
}

function envelopeOf(payload: OrbCommentMetadataPayload): unknown {
    const attribute = payload.lpt1Attributes?.find((item) => item.key === LTP1_CONTEXT_ATTRIBUTE_KEY);
    if (!attribute) throw new Error('missing ltp1.context');
    return JSON.parse(attribute.value);
}

const EVENT_31552: Ltp1PolymarketEventInput = {
    eventId: '31552',
    slug: 'presidential-election-winner-2028',
    title: 'Presidential Election Winner 2028',
    icon: 'https://polymarket-upload.s3.us-east-2.amazonaws.com/presidential-election-winner-2024-afdda358-219d-448a-abb5-ba4d14118d71.png',
    version: 'v1',
    gameId: '',
    categories: ['prediction-market', 'sports/basketball'],
};

describe('Polymarket event entity (spec §5.2–§5.3)', () => {
    test('fixed vector: event 31552 → ltp1/entity/gbqlsexqzmehmy3fjmjzvb6k5vorv6kr', async () => {
        expect(await ltp1PolymarketEventEntityTag('31552')).toBe('ltp1/entity/gbqlsexqzmehmy3fjmjzvb6k5vorv6kr');
    });

    test('event ids must be canonical positive decimal strings', async () => {
        expect(isLtp1PolymarketEventId('31552')).toBe(true);
        for (const id of ['', '0', '031552', '31552.0', '-1', ' 31552', '0x1f']) {
            expect(isLtp1PolymarketEventId(id)).toBe(false);
            await expect(ltp1PolymarketEventEntityTag(id)).rejects.toThrow();
        }
    });
});

describe('polymarket-market (spec §8.9.1)', () => {
    test('tags and envelope equal the spec example', async () => {
        const payload = await buildLtp1PolymarketMarketPayload(EVENT_31552);
        expect(payload.lpt1Tags).toEqual(LTP1_SPEC_EXAMPLES.s8_9_1.tags);
        expect(envelopeOf(payload)).toEqual(LTP1_SPEC_EXAMPLES.s8_9_1.envelope);
    });

    test('categories default to prediction-market (what Android publishes)', async () => {
        const { categories: _, ...event } = EVENT_31552;
        const payload = await buildLtp1PolymarketMarketPayload(event);
        expect(payload.lpt1Tags).toEqual([
            'ltp1',
            'ltp1/category/prediction-market',
            'ltp1/entity/gbqlsexqzmehmy3fjmjzvb6k5vorv6kr',
            'ltp1/platform/polymarket',
            'ltp1/type/polymarket-market',
        ]);
    });

    test('a non-canonical event id, invalid category or more than 20 tags throws', async () => {
        await expect(buildLtp1PolymarketMarketPayload({ ...EVENT_31552, eventId: '031552' })).rejects.toThrow();
        await expect(buildLtp1PolymarketMarketPayload({ ...EVENT_31552, categories: ['Sports'] })).rejects.toThrow();
        const categories = Array.from({ length: 17 }, (_, index) => `topic-${index}`); // 17 + 4 = 21 tags
        await expect(buildLtp1PolymarketMarketPayload({ ...EVENT_31552, categories })).rejects.toThrow(/exceeds/);
    });
});

describe('polymarket-trade (spec §8.9.2)', () => {
    const txHash = '0xc906b71b7ba8fc38bf7f289396f90627c4a86e7ba69ce95394c2635f15cd05d0';
    const proxyWallet = '0x1111111111111111111111111111111111111111';
    const trade = {
        conditionId: '0xabc',
        icon: 'https://example.com/icon.png',
        outcome: 'Yes',
        outcomeIndex: 0,
        price: 0.42,
        proxyWallet,
        side: 'BUY',
        size: 10,
        timestamp: 1793856076,
        title: 'Will X win?',
        tokenId: '123',
        transactionHash: txHash,
    };

    test('tag set: §8.9.2 entity/network/platform/category/type tags + trade and transaction digests', async () => {
        const payload = await buildLtp1PolymarketTradePayload({ event: EVENT_31552, trade });
        // §8.9.2 lists its trade/transaction tags without a derivation, so those two are
        // checked against the spec's digest algorithm over the canonical ids instead.
        const specTags = LTP1_SPEC_EXAMPLES.s8_9_2.tags.filter(
            (tag) => !tag.startsWith('ltp1/trade/') && !tag.startsWith('ltp1/transaction/'),
        );
        expect(payload.lpt1Tags).toEqual(
            [
                ...specTags,
                `ltp1/trade/${specDigest('trade', `polymarket:trade:${txHash}`)}`,
                `ltp1/transaction/${specDigest('transaction', `eip155:137/tx:${txHash}`)}`,
            ].sort(),
        );
    });

    test('envelope has the §8.9.2 layout with API field names and JSON number types', async () => {
        const payload = await buildLtp1PolymarketTradePayload({ event: EVENT_31552, trade });
        const example = LTP1_SPEC_EXAMPLES.s8_9_2.envelope.contexts[0];
        expect(envelopeOf(payload)).toEqual({
            version: '1.0',
            contexts: [
                {
                    ...example,
                    data: {
                        market: example.data.market,
                        trade: {
                            condition_id: '0xabc',
                            icon: 'https://example.com/icon.png',
                            outcome: 'Yes',
                            outcome_index: 0,
                            price: 0.42,
                            proxy_wallet: proxyWallet,
                            side: 'BUY',
                            size: 10,
                            timestamp: 1793856076,
                            title: 'Will X win?',
                            token_id: '123',
                            transaction_hash: txHash,
                        },
                    },
                },
            ],
        });
    });

    test('lowercases EVM addresses and the tx hash before deriving ids (spec §5.5)', async () => {
        const payload = await buildLtp1PolymarketTradePayload({
            event: EVENT_31552,
            trade: {
                ...trade,
                proxyWallet: '0xABCDEFabcdef0000000000000000000000000000',
                transactionHash: txHash.toUpperCase().replace('0X', '0x'),
            },
        });
        const context = (
            envelopeOf(payload) as { contexts: Array<{ id: string; data: { trade: Record<string, unknown> } }> }
        ).contexts[0];
        expect(context.id).toBe(`polymarket:trade:${txHash}`);
        expect(context.data.trade.proxy_wallet).toBe('0xabcdefabcdef0000000000000000000000000000');
    });

    test('creatorIdentities sits beside data and its sender must be the proxy wallet', async () => {
        const payload = await buildLtp1PolymarketTradePayload({
            event: EVENT_31552,
            trade,
            creatorIdentities: { wallet: { senderWallet: proxyWallet } },
        });
        expect(
            (envelopeOf(payload) as { contexts: Array<Record<string, unknown>> }).contexts[0].creatorIdentities,
        ).toEqual({
            wallet: { senderWallet: proxyWallet },
        });
        await expect(
            buildLtp1PolymarketTradePayload({
                event: EVENT_31552,
                trade,
                creatorIdentities: { wallet: { senderWallet: '0x2222222222222222222222222222222222222222' } },
            }),
        ).rejects.toThrow(/senderWallet/);
    });

    test('rejects zero/short hashes, bad wallets, non-integer timestamps, NaN numbers and non-canonical events', async () => {
        const bad = [
            { trade: { ...trade, transactionHash: `0x${'0'.repeat(64)}` } },
            { trade: { ...trade, transactionHash: '0x1234' } },
            { trade: { ...trade, proxyWallet: 'not-a-wallet' } },
            { trade: { ...trade, timestamp: 1.5 } },
            { trade: { ...trade, price: Number.NaN } },
            { event: { ...EVENT_31552, eventId: '1e5' } },
        ];
        for (const override of bad) {
            await expect(buildLtp1PolymarketTradePayload({ event: EVENT_31552, trade, ...override })).rejects.toThrow();
        }
    });
});

describe('hyperliquid-perp-trade (spec §4.6–§4.8, §8.9.8)', () => {
    const example = LTP1_SPEC_EXAMPLES.s8_9_8;
    const data = example.envelope.contexts[0].data;
    const input: Ltp1PerpTradeInput = {
        coin: data.coin,
        assetIndex: Number(data.asset),
        user: data.user,
        tid: data.tid,
        oid: data.oid,
        side: 'B',
        dir: data.dir,
        px: data.px,
        sz: data.sz,
        time: Number(data.time),
        fee: data.fee,
        feeToken: data.feeToken,
        closedPnl: data.closedPnl,
        leverage: data.leverage,
        txHash: data.txHash,
    };

    test('§4.6 vector: the trade tag of txHash 0x11…11 is ltp1/trade/trda23f4ykqrylzn4rcvtxke2rimqtsq', async () => {
        const payload = await buildLtp1PerpTradePayload(input);
        expect(payload.lpt1Tags.filter((tag) => tag.startsWith('ltp1/trade/'))).toEqual([
            'ltp1/trade/trda23f4ykqrylzn4rcvtxke2rimqtsq',
        ]);
    });

    test('envelope equals §8.9.8', async () => {
        expect(envelopeOf(await buildLtp1PerpTradePayload(input))).toEqual(example.envelope);
    });

    test('tags: §8.9.8 minus the unqueryable `xyz:BTC` entity, plus raw coin + digest entity and both networks', async () => {
        const payload = await buildLtp1PerpTradePayload(input);
        const expected = [
            ...example.tags.filter((tag) => tag !== 'ltp1/entity/xyz:BTC'),
            'ltp1/entity/BTC',
            `ltp1/entity/${specDigest('entity', 'hyperliquid:mainnet:perp:0')}`,
            'ltp1/network/hyperliquid-mainnet',
        ].sort();
        expect(payload.lpt1Tags).toEqual(expected);
    });

    test('fractional leverage is left out (Android decodes leverage as an Int)', async () => {
        const envelope = envelopeOf(await buildLtp1PerpTradePayload({ ...input, leverage: 1.5 })) as {
            contexts: Array<{ data: Record<string, unknown> }>;
        };
        expect(envelope.contexts[0].data).not.toHaveProperty('leverage');
    });

    test('writes the optional action, and reads it back', async () => {
        const payload = await buildLtp1PerpTradePayload({ ...input, action: 'increased' });
        const envelope = envelopeOf(payload) as { contexts: Array<{ data: Record<string, unknown> }> };
        expect(envelope.contexts[0].data.action).toBe('increased');
        expect(readLtp1Context(payload.lpt1Attributes)).toMatchObject({ action: 'increased' });
        expect(envelopeOf(await buildLtp1PerpTradePayload(input))).toEqual(example.envelope);
    });

    test('throws on a zero, truncated or missing hash, bad numbers, bad leverage and a mismatched sender', async () => {
        const bad: Array<Partial<Ltp1PerpTradeInput>> = [
            { action: 'liquidated' as Ltp1PerpTradeInput['action'] },
            { txHash: `0x${'0'.repeat(64)}` },
            { txHash: `0x${'1'.repeat(63)}` },
            { txHash: '' },
            { px: '80,394.0' },
            { sz: '1e-3' },
            { time: 1793856076004.5 },
            { leverage: 0 },
            { leverage: -2 },
            { user: '0x123' },
            { assetIndex: -1 },
            { creatorIdentities: { wallet: { senderWallet: '0x2222222222222222222222222222222222222222' } } },
        ];
        for (const override of bad) {
            await expect(buildLtp1PerpTradePayload({ ...input, ...override })).rejects.toThrow();
        }
    });
});

describe('token-swap (spec §4.3, §4.5, §8.9.4, §8.9.15–§8.9.18)', () => {
    type SwapExample = (typeof LTP1_SPEC_EXAMPLES)['s8_9_15'];

    function assetInput(asset: SwapExample['envelope']['contexts'][0]['data']['fromAsset']): Ltp1SwapAssetInput {
        return {
            assetId: asset.assetId,
            name: asset.name,
            symbol: asset.symbol,
            decimals: asset.decimals,
            rawQuantity: asset.quantity.raw,
            displayQuantity: asset.quantity.display,
        };
    }

    function inputFor(example: SwapExample): Ltp1TokenSwapInput {
        const context = example.envelope.contexts[0];
        return {
            chainId: Number(context.network.split(':')[1]),
            txHash: context.data.txHash,
            category: context.categories[0] === 'defi/bridge' ? 'bridge' : 'swap',
            platform: context.platform,
            fromAsset: assetInput(context.data.fromAsset),
            toAsset: assetInput(context.data.toAsset),
            side: context.data.side,
            txType: context.data.txType,
        };
    }

    test('§8.9.15 Uniswap v3 swap: tags and envelope', async () => {
        const payload = await buildLtp1TokenSwapPayload(inputFor(LTP1_SPEC_EXAMPLES.s8_9_15));
        expect(payload.lpt1Tags).toEqual(LTP1_SPEC_EXAMPLES.s8_9_15.tags);
        expect(envelopeOf(payload)).toEqual(LTP1_SPEC_EXAMPLES.s8_9_15.envelope);
    });

    test('§8.9.16 Across bridge: both chains get a network tag, same-symbol sides stay separate', async () => {
        const payload = await buildLtp1TokenSwapPayload(inputFor(LTP1_SPEC_EXAMPLES.s8_9_16));
        expect(payload.lpt1Tags).toEqual(LTP1_SPEC_EXAMPLES.s8_9_16.tags);
        expect(envelopeOf(payload)).toEqual(LTP1_SPEC_EXAMPLES.s8_9_16.envelope);
    });

    test('§8.9.17 sending wallet + one Firefly identity', async () => {
        const example = LTP1_SPEC_EXAMPLES.s8_9_17;
        const payload = await buildLtp1TokenSwapPayload({
            ...inputFor(example),
            creatorIdentities: example.envelope.contexts[0].creatorIdentities as Ltp1CreatorIdentities,
        });
        expect(payload.lpt1Tags).toEqual(example.tags);
        expect(envelopeOf(payload)).toEqual(example.envelope);
    });

    test('§8.9.18 wallet-only creatorIdentities', async () => {
        const example = LTP1_SPEC_EXAMPLES.s8_9_18;
        const payload = await buildLtp1TokenSwapPayload({
            ...inputFor(example),
            creatorIdentities: example.envelope.contexts[0].creatorIdentities,
        });
        expect(payload.lpt1Tags).toEqual(example.tags);
        expect(envelopeOf(payload)).toEqual(example.envelope);
    });

    test('§8.9.4 tags (structural example: the context id carries the real hash) + §4.5 snapshot fields', async () => {
        const example = LTP1_SPEC_EXAMPLES.s8_9_4;
        const context = example.envelope.contexts[0];
        const payload = await buildLtp1TokenSwapPayload({
            chainId: 1,
            txHash: context.id.split('/tx:')[1],
            category: 'swap',
            platform: 'uniswap-v3',
            fromAsset: assetInput(context.data.fromAsset),
            toAsset: assetInput(context.data.toAsset),
            side: context.data.side,
            txType: context.data.txType,
            usdValue: context.data.usd_value,
            timestamp: context.data.timestamp,
            executionPlatform: { address: context.data.platform.address },
        });
        expect(payload.lpt1Tags).toEqual(example.tags);
        expect(envelopeOf(payload)).toEqual({
            version: '1.0',
            contexts: [{ ...context, data: { ...context.data, txHash: context.id.split('/tx:')[1] } }],
        });
    });

    test('symbol tags drop `$`; a symbol that is only `$` throws', async () => {
        const base = inputFor(LTP1_SPEC_EXAMPLES.s8_9_15);
        const payload = await buildLtp1TokenSwapPayload({ ...base, toAsset: { ...base.toAsset, symbol: '$USDC' } });
        expect(payload.lpt1Tags).toContain('ltp1/toAsset/symbol/usdc');
        await expect(
            buildLtp1TokenSwapPayload({ ...base, toAsset: { ...base.toAsset, symbol: '$$' } }),
        ).rejects.toThrow();
    });

    test('directional labels truncate on UTF-8 boundaries within 50 bytes', async () => {
        const base = inputFor(LTP1_SPEC_EXAMPLES.s8_9_15);
        const payload = await buildLtp1TokenSwapPayload({
            ...base,
            fromAsset: { ...base.fromAsset, name: '中'.repeat(30) },
        });
        const tag = payload.lpt1Tags.find((item) => item.startsWith('ltp1/fromAsset/name/'))!;
        expect(new TextEncoder().encode(tag).length).toBeLessThanOrEqual(50);
        expect(tag).toBe(`ltp1/fromAsset/name/${'中'.repeat(10)}`); // 20-byte prefix + 10 × 3 bytes
    });

    test('rejects invalid hashes, mixed-format asset ids, bad quantities and bad snapshot fields', async () => {
        const base = inputFor(LTP1_SPEC_EXAMPLES.s8_9_15);
        const bad: Array<Partial<Ltp1TokenSwapInput>> = [
            { txHash: 'xxxxx' },
            { txHash: `0x${'0'.repeat(64)}` },
            { chainId: 0 },
            { fromAsset: { ...base.fromAsset, assetId: 'eip155:1/erc20:0x123' } },
            { fromAsset: { ...base.fromAsset, rawQuantity: '1.5' } },
            { fromAsset: { ...base.fromAsset, decimals: 256 } },
            { usdValue: '$2,500' },
            { timestamp: -1 },
            { executionPlatform: { address: 'router' } },
            { platform: 'Uniswap V3' },
        ];
        for (const override of bad) {
            await expect(buildLtp1TokenSwapPayload({ ...base, ...override })).rejects.toThrow();
        }
    });
});

describe('Polymarket event comment (LTP-1 + legacy lpt1)', () => {
    const position: Lpt1PositionInput = {
        conditionId: '0xcond',
        outcome: 'Argentina',
        outcomeIndex: 0,
        shares: 12.5,
        price: 0.41,
        marketId: '559641',
    };
    const fifaSlug = 'fifwc-arg-egy-2026-07-07';
    const fifaEvent: Ltp1PolymarketEventInput = { ...EVENT_31552, slug: fifaSlug, categories: undefined };

    test('LTP-1 tags first (sorted), then the legacy block in its own order, within 20 tags', async () => {
        const payload = await buildPolymarketEventCommentPayload({ eventSlug: fifaSlug, event: fifaEvent, position });
        const ltp1 = await buildLtp1PolymarketMarketPayload(fifaEvent);
        const legacy = buildOrbComposePayload({ eventSlug: fifaSlug, position });
        expect(payload.lpt1Tags).toEqual([...ltp1.lpt1Tags, ...legacy.lpt1Tags]);
        expect(payload.lpt1Tags.length).toBeLessThanOrEqual(20);
        expect(payload.lpt1Attributes).toEqual([...ltp1.lpt1Attributes!, ...legacy.lpt1Attributes!]);
    });

    // The real event from `/v1/polymarket/event/detail` whose entry failed on staging: a 42-character slug
    // (the legacy item key allows 40) and the publisher's real position in it.
    const FED_EVENT: Ltp1PolymarketEventInput = {
        eventId: '770450',
        slug: 'fed-decision-in-december-20260729232808632',
        title: 'Fed Decision in December?',
        icon: 'https://polymarket-upload.s3.us-east-2.amazonaws.com/fed-decision-in-september-762-c4RyWuxRPo1L.jpg',
        version: 'v1',
        gameId: '',
    };
    const FED_POSITION: Lpt1PositionInput = {
        conditionId: '0xa5f8a44504de30fa36fff2406b2b27b3d15476ed50448e4fc3ead4861d8a5e3e',
        outcome: 'Yes',
        outcomeIndex: 0,
        shares: '17.027',
        price: '0.1109',
        marketId: '3215009',
    };

    test('a slug too long for a legacy item key publishes the LTP-1 Take alone', async () => {
        const ltp1 = await buildLtp1PolymarketMarketPayload(FED_EVENT);
        for (const position of [FED_POSITION, null]) {
            const payload = await buildPolymarketEventCommentPayload({
                eventSlug: FED_EVENT.slug,
                event: FED_EVENT,
                position,
            });
            expect(payload).toEqual(ltp1);
            expect(payload.lpt1Tags.every((tag) => !tag.startsWith('lpt1'))).toBe(true);
            expect(readLtp1Context(payload.lpt1Attributes)).toMatchObject({
                type: 'polymarket-market',
                market: { id: '770450', slug: FED_EVENT.slug },
            });
        }
    });

    test('past the 20-tag budget the legacy position block goes first, then the whole legacy block', async () => {
        // 11 LTP-1 tags: 11 + 14 (legacy with position) is over budget, 11 + 8 (legacy without) fits.
        const deep = {
            ...fifaEvent,
            categories: ['prediction-market', 'sports/soccer/world-cup', 'politics/us', 'crypto'],
        };
        const ltp1 = await buildLtp1PolymarketMarketPayload(deep);
        expect(ltp1.lpt1Tags).toHaveLength(11);
        const payload = await buildPolymarketEventCommentPayload({ eventSlug: fifaSlug, event: deep, position });
        expect(payload.lpt1Tags).toEqual([
            ...ltp1.lpt1Tags,
            ...buildOrbComposePayload({ eventSlug: fifaSlug }).lpt1Tags,
        ]);
        expect(payload.lpt1Attributes).toEqual(ltp1.lpt1Attributes);

        const deeper = { ...deep, categories: [...deep.categories, 'economy/fed/rates', 'finance/macro/us'] };
        const ltp1Only = await buildLtp1PolymarketMarketPayload(deeper);
        expect(ltp1Only.lpt1Tags.length + 8).toBeGreaterThan(20);
        expect(await buildPolymarketEventCommentPayload({ eventSlug: fifaSlug, event: deeper, position })).toEqual(
            ltp1Only,
        );
    });

    test('without an event identity only the legacy payload is produced', async () => {
        expect(await buildPolymarketEventCommentPayload({ eventSlug: fifaSlug, event: null, position })).toEqual(
            buildOrbComposePayload({ eventSlug: fifaSlug, position }),
        );
    });
});
