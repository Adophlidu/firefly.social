import { MetadataAttributeType } from '@dimensiondev/enums';
import { LTP1_SPEC_EXAMPLES } from '@tests/fixtures/ltp1SpecExamples.js';
import { describe, expect, test } from 'vitest';

import { resolveLtp1TokenAsset } from '#/helpers/ltp1/assets.js';
import { type Ltp1CreatorIdentities, readLtp1Context } from '#/helpers/ltp1/contexts.js';
import { buildLtp1PerpTradePayload, ltp1PerpsEntityTag } from '#/helpers/ltp1/producers/perps.js';
import {
    buildLtp1PolymarketMarketPayload,
    buildLtp1PolymarketTradePayload,
} from '#/helpers/ltp1/producers/polymarket.js';
import { buildLtp1TokenSwapPayload } from '#/helpers/ltp1/producers/token.js';
import { LTP1_CONTEXT_ATTRIBUTE_KEY } from '#/helpers/ltp1/protocol.js';
import { fireflyPositionAttribute } from '#/helpers/takes/fireflyPosition.js';
import { buildLtp1PerpsTakePayload, buildLtp1TokenTakePayload } from '#/helpers/takes/takePayloads.js';
import type { MetadataAttribute } from '#/providers/lens/metadata/Base.js';

function contextAttribute(value: unknown): MetadataAttribute[] {
    return [
        {
            key: LTP1_CONTEXT_ATTRIBUTE_KEY,
            type: MetadataAttributeType.JSON,
            value: typeof value === 'string' ? value : JSON.stringify(value),
        },
    ];
}

function envelope(...contexts: unknown[]) {
    return { version: '1.0', contexts };
}

const event = {
    eventId: '31552',
    slug: 'presidential-election-winner-2028',
    title: 'Presidential Election Winner 2028',
    icon: 'https://example.com/icon.png',
    version: 'v2',
    gameId: '9',
};
const USER = '0x368a9c423d0ce3d9887950125b1db4bb306c1b7d';
const TX_HASH = `0x${'ab'.repeat(32)}`;

describe('round trip: every producer output parses back into its typed context', () => {
    test('polymarket-market', async () => {
        const payload = await buildLtp1PolymarketMarketPayload(event);
        expect(readLtp1Context(payload.takeAttributes)).toEqual({
            type: 'polymarket-market',
            id: 'polymarket:event:31552',
            categories: ['prediction-market'],
            market: { id: '31552', slug: event.slug, title: event.title, icon: event.icon, version: 'v2', gameId: '9' },
        });
    });

    test('polymarket-trade (with creatorIdentities)', async () => {
        const payload = await buildLtp1PolymarketTradePayload({
            event,
            trade: {
                conditionId: '0xcond',
                icon: '',
                outcome: 'Yes',
                outcomeIndex: 1,
                price: 0.3,
                proxyWallet: USER,
                side: 'SELL',
                size: 4,
                timestamp: 1793856076,
                title: 'Market',
                tokenId: '42',
                transactionHash: TX_HASH,
            },
            creatorIdentities: {
                wallet: { senderWallet: USER },
                identities: { platform: 'farcaster', id: '5650', name: 'Vitalik Buterin', handle: 'vitalik.eth' },
            },
        });
        expect(readLtp1Context(payload.takeAttributes)).toMatchObject({
            type: 'polymarket-trade',
            id: `polymarket:trade:${TX_HASH}`,
            market: { id: '31552' },
            trade: { outcomeIndex: 1, price: 0.3, size: 4, timestamp: 1793856076, proxyWallet: USER, tokenId: '42' },
            creatorIdentities: {
                wallet: { senderWallet: USER },
                identities: { platform: 'farcaster', id: '5650', name: 'Vitalik Buterin', handle: 'vitalik.eth' },
            },
        });
    });

    test('token-swap (§8.9.17 input)', async () => {
        const context = LTP1_SPEC_EXAMPLES.s8_9_17.envelope.contexts[0];
        const asset = (item: typeof context.data.fromAsset) => ({
            assetId: item.assetId,
            name: item.name,
            symbol: item.symbol,
            decimals: item.decimals,
            rawQuantity: item.quantity.raw,
            displayQuantity: item.quantity.display,
        });
        const payload = await buildLtp1TokenSwapPayload({
            chainId: 1,
            txHash: context.data.txHash,
            category: 'swap',
            platform: 'uniswap-v3',
            fromAsset: asset(context.data.fromAsset),
            toAsset: asset(context.data.toAsset),
            side: 'sell',
            txType: 'swap',
            usdValue: '2500.00',
            timestamp: 1793856076,
            executionPlatform: { address: '0xe592427a0aece92de3edee1f18e0157c05861564' },
            creatorIdentities: context.creatorIdentities as Ltp1CreatorIdentities,
        });
        expect(readLtp1Context(payload.takeAttributes)).toEqual({
            type: 'token-swap',
            id: context.id,
            platform: 'uniswap-v3',
            categories: ['defi/swap'],
            network: 'eip155:1',
            fromAsset: context.data.fromAsset,
            toAsset: context.data.toAsset,
            side: 'sell',
            txType: 'swap',
            txHash: context.data.txHash,
            usdValue: '2500.00',
            timestamp: 1793856076,
            executionPlatform: { chain: '1', address: '0xe592427a0aece92de3edee1f18e0157c05861564' },
            creatorIdentities: context.creatorIdentities,
        });
    });

    test('hyperliquid-perp-market (web producer, dual layout)', async () => {
        const payload = buildLtp1PerpsTakePayload({
            coin: 'BTC',
            assetIndex: 0,
            entityTag: await ltp1PerpsEntityTag(0),
            position: { schema: 1, kind: 'perps', coin: 'BTC', leverage: 5, side: 'long', usdValue: 100 },
        });
        expect(readLtp1Context(payload.takeAttributes)).toEqual({
            type: 'hyperliquid-perp-market',
            id: 'hyperliquid:mainnet:perp:0',
            categories: ['derivatives/perpetuals'],
            assetIndex: 0,
            coin: 'BTC',
        });
    });

    test('hyperliquid-perp-trade', async () => {
        const payload = await buildLtp1PerpTradePayload({
            coin: 'ETH',
            assetIndex: 1,
            user: USER,
            tid: '1',
            oid: '2',
            side: 'A',
            dir: 'Close Long',
            px: '3000.5',
            sz: '0.1',
            time: 1793856076,
            fee: '0.01',
            feeToken: 'USDC',
            closedPnl: '-1.25',
            leverage: 20,
            txHash: TX_HASH,
            creatorIdentities: { wallet: { senderWallet: USER } },
        });
        expect(readLtp1Context(payload.takeAttributes)).toEqual({
            type: 'hyperliquid-perp-trade',
            id: `hyperliquid:mainnet:trade:${TX_HASH}`,
            categories: ['derivatives/perpetuals'],
            marketId: 'hyperliquid:mainnet:perp:1',
            coin: 'ETH',
            user: USER,
            tid: '1',
            oid: '2',
            side: 'A',
            dir: 'Close Long',
            px: '3000.5',
            sz: '0.1',
            fee: '0.01',
            feeToken: 'USDC',
            closedPnl: '-1.25',
            priceQuote: 'iso4217:USD',
            time: 1793856076,
            leverage: 20,
            txHash: TX_HASH,
            creatorIdentities: { wallet: { senderWallet: USER } },
        });
    });

    test('onchain-asset (with the firefly.position side channel present)', async () => {
        const asset = resolveLtp1TokenAsset({ token: { id: 'bitcoin', name: 'Bitcoin', symbol: 'BTC' } })!;
        const payload = await buildLtp1TokenTakePayload({
            asset,
            position: { schema: 1, kind: 'token', symbol: 'BTC', amount: 1, usdValue: 1 },
        });
        expect(readLtp1Context(payload.takeAttributes)).toEqual({
            type: 'onchain-asset',
            id: 'bip122:000000000019d6689c085ae165831e93/slip44:0',
            categories: ['asset/native'],
            network: 'bip122:000000000019d6689c085ae165831e93',
            asset: {
                kind: 'native',
                standard: 'slip44',
                assetId: 'bip122:000000000019d6689c085ae165831e93/slip44:0',
                name: 'Bitcoin',
                symbol: 'BTC',
                decimals: 8,
            },
        });
    });
});

describe('spec and Android layouts', () => {
    test('§8.9.1 example parses', () => {
        expect(readLtp1Context(contextAttribute(LTP1_SPEC_EXAMPLES.s8_9_1.envelope))).toMatchObject({
            type: 'polymarket-market',
            categories: ['prediction-market', 'sports/basketball'],
            market: { id: '31552', title: 'Presidential Election Winner 2028' },
        });
    });

    test('§8.9.5 spec layout: typed object + untyped companion', () => {
        expect(readLtp1Context(contextAttribute(LTP1_SPEC_EXAMPLES.s8_9_5.envelope))).toEqual({
            type: 'hyperliquid-perp-market',
            id: 'hyperliquid:mainnet:perp:0',
            categories: ['derivatives/perpetuals'],
            assetIndex: 0,
            coin: 'BTC',
        });
    });

    test('Android layout: asset + market on the typed object, no companion', () => {
        const android = envelope({
            type: 'hyperliquid-perp-market',
            id: 'hyperliquid:mainnet:perp:110000',
            platform: 'hyperliquid',
            categories: ['derivatives/perpetuals'],
            asset: 110000,
            market: { name: 'xyz:XYZ100' },
        });
        expect(readLtp1Context(contextAttribute(android))).toMatchObject({ assetIndex: 110000, coin: 'xyz:XYZ100' });
    });

    test('§8.9.8 perps trade, §8.9.15 swap and §8.9.18 bridge parse', () => {
        expect(readLtp1Context(contextAttribute(LTP1_SPEC_EXAMPLES.s8_9_8.envelope))).toMatchObject({
            type: 'hyperliquid-perp-trade',
            coin: 'BTC',
            leverage: 10,
            time: 1793856076,
        });
        expect(readLtp1Context(contextAttribute(LTP1_SPEC_EXAMPLES.s8_9_15.envelope))).toMatchObject({
            type: 'token-swap',
            fromAsset: { symbol: 'WETH', decimals: 18 },
            toAsset: { symbol: 'USDC', decimals: 6 },
        });
        expect(readLtp1Context(contextAttribute(LTP1_SPEC_EXAMPLES.s8_9_18.envelope))).toMatchObject({
            type: 'token-swap',
            categories: ['defi/bridge'],
            creatorIdentities: { wallet: { senderWallet: '0xd01644b971cbf9f4577894b4f3207b79f301b67a' } },
        });
    });

    test('Android unknown-value defaults read as absent: leverage 0, timestamp 0, platform {}', () => {
        const trade = structuredClone(LTP1_SPEC_EXAMPLES.s8_9_8.envelope);
        trade.contexts[0].data.leverage = 0;
        expect(readLtp1Context(contextAttribute(trade))).not.toHaveProperty('leverage');

        const swap = structuredClone(LTP1_SPEC_EXAMPLES.s8_9_15.envelope);
        Object.assign(swap.contexts[0].data, { timestamp: 0, platform: {} });
        const parsed = readLtp1Context(contextAttribute(swap));
        expect(parsed).not.toHaveProperty('timestamp');
        expect(parsed).not.toHaveProperty('executionPlatform');
    });

    test('perps trade `action` (Android, outside the spec) reads as a normalised enum; unknown is absent', () => {
        const read = (action: unknown) => {
            const trade = structuredClone(LTP1_SPEC_EXAMPLES.s8_9_8.envelope);
            Object.assign(trade.contexts[0].data, { action });
            return readLtp1Context(contextAttribute(trade));
        };
        expect(read('Open')).toMatchObject({ action: 'open' });
        expect(read(' CLOSE ')).toMatchObject({ action: 'close' });
        expect(read('increased')).toMatchObject({ action: 'increased' });
        expect(read('Reduced')).toMatchObject({ action: 'reduced' });
        expect(read('Flip')).toMatchObject({ action: 'reversed' });
        expect(read('reversed')).toMatchObject({ action: 'reversed' });
        expect(read('liquidated')).not.toHaveProperty('action');
        expect(read(3)).not.toHaveProperty('action');
        expect(readLtp1Context(contextAttribute(LTP1_SPEC_EXAMPLES.s8_9_8.envelope))).not.toHaveProperty('action');
    });

    test('Android identity spelling: `twitter` reads as `x`, a leading @ is dropped', () => {
        const swap = structuredClone(LTP1_SPEC_EXAMPLES.s8_9_18.envelope);
        Object.assign(swap.contexts[0].creatorIdentities, {
            identities: { platform: 'twitter', id: '1234567890123456789', handle: '@example_user' },
        });
        expect(readLtp1Context(contextAttribute(swap))).toMatchObject({
            creatorIdentities: { identities: { platform: 'x', id: '1234567890123456789', handle: 'example_user' } },
        });
    });

    test('a malformed creatorIdentities is dropped without rejecting the trade', () => {
        const swap = structuredClone(LTP1_SPEC_EXAMPLES.s8_9_18.envelope);
        Object.assign(swap.contexts[0].creatorIdentities, {
            wallet: { senderWallet: '0xD01644B971CBF9F4577894B4F3207B79F301B67A' },
        });
        const parsed = readLtp1Context(contextAttribute(swap));
        expect(parsed).toMatchObject({ type: 'token-swap' });
        expect(parsed).not.toHaveProperty('creatorIdentities');
    });

    test('the attribute is matched by key only (the Lens API may omit its type)', () => {
        const attribute = {
            key: LTP1_CONTEXT_ATTRIBUTE_KEY,
            value: JSON.stringify(LTP1_SPEC_EXAMPLES.s8_9_1.envelope),
        };
        expect(readLtp1Context([attribute as unknown as MetadataAttribute])).toMatchObject({
            type: 'polymarket-market',
        });
    });
});

describe('malformed or foreign input returns null', () => {
    const valid8_9_8 = LTP1_SPEC_EXAMPLES.s8_9_8.envelope;

    test.each([
        ['no attributes', undefined],
        ['empty attributes', []],
        [
            'a foreign attribute only',
            [fireflyPositionAttribute({ schema: 1, kind: 'token', symbol: 'X', amount: 1, usdValue: 1 })],
        ],
        ['invalid JSON', contextAttribute('{not json')],
        ['a JSON array', contextAttribute('[]')],
        ['another version', contextAttribute({ ...valid8_9_8, version: '2.0' })],
        ['no contexts', contextAttribute(envelope())],
        [
            'more than 8 contexts',
            contextAttribute(envelope(...Array.from({ length: 9 }, () => valid8_9_8.contexts[0]))),
        ],
        ['an unknown type', contextAttribute(envelope({ type: 'hyperliquid-perp-fill', id: 'x' }))],
        ['a non-object context', contextAttribute(envelope('polymarket-market'))],
    ])('%s', (_, attributes) => {
        expect(readLtp1Context(attributes as MetadataAttribute[] | undefined)).toBeNull();
    });

    test('polymarket: non-canonical event id or an id that does not match data.market.id', () => {
        const nonCanonical = structuredClone(LTP1_SPEC_EXAMPLES.s8_9_1.envelope);
        nonCanonical.contexts[0].data.market.id = '031552';
        expect(readLtp1Context(contextAttribute(nonCanonical))).toBeNull();

        const mismatch = structuredClone(LTP1_SPEC_EXAMPLES.s8_9_1.envelope);
        mismatch.contexts[0].id = 'polymarket:event:1';
        expect(readLtp1Context(contextAttribute(mismatch))).toBeNull();
    });

    test('polymarket-trade: the §8.9.2 placeholder proxy_wallet is not an address', () => {
        expect(readLtp1Context(contextAttribute(LTP1_SPEC_EXAMPLES.s8_9_2.envelope))).toBeNull();
    });

    test('perps trade: zero hash, id/hash mismatch, mixed-case user, non-numeric price', () => {
        const zero = `0x${'0'.repeat(64)}`;
        const cases = [
            { id: `hyperliquid:mainnet:trade:${zero}`, data: { txHash: zero } },
            { id: 'hyperliquid:mainnet:trade:0x2222222222222222222222222222222222222222222222222222222222222222' },
            { data: { user: '0x368A9C423D0CE3D9887950125B1DB4BB306C1B7D' } },
            { data: { px: 'NaN' } },
            { data: { time: '1793856076.5' } },
        ];
        for (const patch of cases) {
            const value = structuredClone(valid8_9_8);
            Object.assign(value.contexts[0], { id: patch.id ?? value.contexts[0].id });
            Object.assign(value.contexts[0].data, patch.data ?? {});
            expect(readLtp1Context(contextAttribute(value))).toBeNull();
        }
    });

    test('perps market: companion asset that disagrees with the id, or neither layout present', () => {
        const disagree = structuredClone(LTP1_SPEC_EXAMPLES.s8_9_5.envelope);
        disagree.contexts[1].asset = 3;
        expect(readLtp1Context(contextAttribute(disagree))).toBeNull();
        expect(readLtp1Context(contextAttribute(envelope(LTP1_SPEC_EXAMPLES.s8_9_5.envelope.contexts[0])))).toBeNull();
    });

    test('swap / asset: mixed-case EVM asset ids are rejected (spec §5.5)', () => {
        const swap = structuredClone(LTP1_SPEC_EXAMPLES.s8_9_15.envelope);
        swap.contexts[0].data.toAsset.assetId = 'eip155:1/erc20:0xA0b86991c6218b36c1d19d4a2e9eB0cE3606eB48';
        expect(readLtp1Context(contextAttribute(swap))).toBeNull();

        const asset = envelope({
            type: 'onchain-asset',
            id: 'eip155:1/erc20:0x6982508145454Ce325dDbE47a25d4ec3d2311933',
            categories: ['asset/fungible-token'],
            network: 'eip155:1',
            data: {
                asset: {
                    kind: 'fungible-token',
                    standard: 'erc20',
                    assetId: 'eip155:1/erc20:0x6982508145454Ce325dDbE47a25d4ec3d2311933',
                    name: 'Pepe',
                    decimals: 18,
                },
            },
        });
        expect(readLtp1Context(contextAttribute(asset))).toBeNull();
    });
});
