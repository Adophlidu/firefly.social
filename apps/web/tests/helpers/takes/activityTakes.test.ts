import { PolymarketBetType, PredictionPlatform, WatchType } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import { readLtp1Context } from '#/helpers/ltp1/contexts.js';
import { buildLtp1PerpTradePayload } from '#/helpers/ltp1/producers/perps.js';
import { buildLtp1PolymarketTradePayload } from '#/helpers/ltp1/producers/polymarket.js';
import { buildLtp1TokenSwapPayload } from '#/helpers/ltp1/producers/token.js';
import {
    resolveLtp1CreatorIdentity,
    resolvePredictionTakeEventSlug,
    toLtp1PerpTradeInput,
    toLtp1PlatformSlug,
    toLtp1PolymarketTradeInput,
    toLtp1TokenSwapInput,
} from '#/helpers/takes/activityTakes.js';
import type {
    BetsActivity,
    FireflyDisplayInfo,
    PerpsActivity,
    SwapActivity,
    SwapToken,
} from '#/providers/types/Firefly.js';
import type { BetsEventDataForUI } from '#/types/prediction.js';

const PROXY = '0xAbCdEf0123456789aBcDeF0123456789AbCdEf01';
const OWNER = '0x1111111111111111111111111111111111111111';
const TX_HASH = `0x${'Ab'.repeat(32)}`;
const ZERO_HASH = `0x${'0'.repeat(64)}`;
const FIREFLY_UID = '3f2b8c1e-5d4a-4b6e-9c7d-1a2b3c4d5e6f';

function displayInfo(overrides: Partial<FireflyDisplayInfo> | Record<string, unknown> = {}) {
    return {
        id: null,
        handle: null,
        name: null,
        avatar: null,
        type: null,
        socialId: null,
        walletAddress: null,
        ...overrides,
    } as FireflyDisplayInfo;
}

describe('resolveLtp1CreatorIdentity (spec §4.4)', () => {
    test('maps the feed account types onto identity platforms', () => {
        expect(
            resolveLtp1CreatorIdentity(
                displayInfo({
                    type: 'farcaster',
                    id: '5650',
                    socialId: '5650',
                    handle: 'vitalik.eth',
                    name: 'Vitalik',
                }),
            ),
        ).toEqual({ platform: 'farcaster', id: '5650', name: 'Vitalik', handle: 'vitalik.eth' });
        expect(
            resolveLtp1CreatorIdentity(displayInfo({ type: WatchType.Twitter, socialId: '1234', handle: 'user' })),
        ).toEqual({ platform: 'x', id: '1234', handle: 'user' });
        expect(resolveLtp1CreatorIdentity(displayInfo({ type: 'bsky', socialId: 'did:plc:abc' }))).toEqual({
            platform: 'bluesky',
            id: 'did:plc:abc',
        });
        expect(resolveLtp1CreatorIdentity(displayInfo({ type: 'firefly', socialId: FIREFLY_UID }))).toEqual({
            platform: 'firefly',
            id: FIREFLY_UID,
        });
    });

    test('a wallet entry contributes its ENS name only', () => {
        expect(
            resolveLtp1CreatorIdentity(displayInfo({ type: WatchType.Wallet, handle: 'thefireflyapp.eth', id: OWNER })),
        ).toEqual({ platform: 'ens', id: 'thefireflyapp.eth' });
        expect(resolveLtp1CreatorIdentity(displayInfo({ type: WatchType.Wallet, handle: OWNER, id: OWNER }))).toBe(
            undefined,
        );
    });

    test('drops ids the spec rejects instead of inventing another account', () => {
        expect(resolveLtp1CreatorIdentity(displayInfo({ type: 'firefly', socialId: '1491881112' }))).toBe(undefined);
        expect(resolveLtp1CreatorIdentity(displayInfo({ type: 'farcaster', socialId: 'vitalik' }))).toBe(undefined);
        expect(resolveLtp1CreatorIdentity(displayInfo({ type: WatchType.Twitter, socialId: 'elonmusk' }))).toBe(
            undefined,
        );
        expect(resolveLtp1CreatorIdentity(displayInfo({ type: 'seekerid', socialId: 'x.skr' }))).toBe(undefined);
        expect(resolveLtp1CreatorIdentity(undefined)).toBe(undefined);
    });

    test('omits name / handle that only echo the id', () => {
        expect(
            resolveLtp1CreatorIdentity(
                displayInfo({ type: 'firefly', id: FIREFLY_UID, socialId: FIREFLY_UID, handle: FIREFLY_UID }),
            ),
        ).toEqual({ platform: 'firefly', id: FIREFLY_UID });
    });
});

// ---- Prediction ---------------------------------------------------------------------

function bet(overrides: Partial<BetsActivity> = {}) {
    return {
        platform: PredictionPlatform.Polymarket,
        topicId: 'presidential-election-winner-2028',
        transactionHash: TX_HASH,
        proxyWallet: PROXY,
        owner: OWNER,
        wallet: OWNER,
        conditionId: '0xC0FFEE',
        asset: '1234567890',
        side: PolymarketBetType.Buy,
        outcome: 'Yes',
        outcomeIndex: 0,
        price: '0.5',
        size: '1000.4',
        timestamp: 1_793_856_076,
        title: 'Will X win?',
        icon: 'https://example.com/market.png',
        displayInfo: displayInfo({ type: 'farcaster', socialId: '5650', handle: 'vitalik.eth' }),
        ...overrides,
    } as unknown as BetsActivity;
}

function event(overrides: Partial<BetsEventDataForUI> = {}) {
    return {
        id: '31552',
        slug: 'presidential-election-winner-2028',
        title: 'Presidential Election Winner 2028',
        icon: 'https://example.com/event.png',
        platform: PredictionPlatform.Polymarket,
        markets: [
            { conditionId: '0xother', version: 'v1' },
            { conditionId: '0xc0ffee', version: 'v2' },
        ],
        sportData: { gameId: 42 },
        ...overrides,
    } as unknown as BetsEventDataForUI;
}

describe('Prediction activity → polymarket-trade', () => {
    test('round trip: adapter → producer → readLtp1Context', async () => {
        const input = toLtp1PolymarketTradeInput(bet(), event());
        expect(input).not.toBeNull();
        const payload = await buildLtp1PolymarketTradePayload(input!);
        const context = readLtp1Context(payload.takeAttributes);

        expect(context).toEqual({
            type: 'polymarket-trade',
            id: `polymarket:trade:${TX_HASH.toLowerCase()}`,
            categories: ['prediction-market'],
            market: {
                id: '31552',
                slug: 'presidential-election-winner-2028',
                title: 'Presidential Election Winner 2028',
                icon: 'https://example.com/event.png',
                // the version of the traded market, matched by conditionId
                version: 'v2',
                gameId: '42',
            },
            trade: {
                conditionId: '0xc0ffee',
                icon: 'https://example.com/market.png',
                outcome: 'Yes',
                outcomeIndex: 0,
                price: 0.5,
                proxyWallet: PROXY.toLowerCase(),
                side: 'buy',
                size: 1000.4,
                timestamp: 1_793_856_076,
                title: 'Will X win?',
                tokenId: '1234567890',
                transactionHash: TX_HASH.toLowerCase(),
            },
            creatorIdentities: {
                wallet: { senderWallet: PROXY.toLowerCase(), ownerWallet: OWNER },
                identities: { platform: 'farcaster', id: '5650', handle: 'vitalik.eth' },
            },
        });
        expect(payload.takeTags).toContain('ltp1/entity/gbqlsexqzmehmy3fjmjzvb6k5vorv6kr');
        expect(payload.takeTags).toContain('ltp1/type/polymarket-trade');
    });

    test('a proxy that is its own owner carries no ownerWallet', async () => {
        const input = toLtp1PolymarketTradeInput(bet({ owner: PROXY, wallet: PROXY }), event());
        expect(input?.creatorIdentities?.wallet).toEqual({ senderWallet: PROXY.toLowerCase() });
    });

    test('the button needs a Polymarket trade the context can describe', () => {
        expect(resolvePredictionTakeEventSlug(bet())).toBe('presidential-election-winner-2028');
        expect(resolvePredictionTakeEventSlug(bet({ platform: PredictionPlatform.Opinion }))).toBeNull();
        expect(resolvePredictionTakeEventSlug(bet({ topicId: '' }))).toBeNull();
        expect(resolvePredictionTakeEventSlug(bet({ transactionHash: '0xopen' }))).toBeNull();
        expect(resolvePredictionTakeEventSlug(bet({ transactionHash: ZERO_HASH }))).toBeNull();
        expect(resolvePredictionTakeEventSlug(bet({ proxyWallet: '' }))).toBeNull();
        expect(resolvePredictionTakeEventSlug(bet({ asset: '' }))).toBeNull();
        expect(resolvePredictionTakeEventSlug(bet({ price: 'abc' }))).toBeNull();
    });

    test('an event without a canonical numeric id cannot be the context market', () => {
        expect(toLtp1PolymarketTradeInput(bet(), event({ id: 'presidential-election-winner-2028' }))).toBeNull();
        expect(toLtp1PolymarketTradeInput(bet(), event({ id: '031552' }))).toBeNull();
    });
});

// ---- Perps --------------------------------------------------------------------------

function perps(overrides: Partial<PerpsActivity> = {}) {
    return {
        tx_key: TX_HASH,
        hash: TX_HASH,
        owner: '0x368A9C423D0CE3D9887950125B1DB4BB306C1B7D',
        wallet: '0x368A9C423D0CE3D9887950125B1DB4BB306C1B7D',
        coin: 'BTC',
        asset: '0',
        side: 'long',
        dir: 'Open Long',
        action: 'Open',
        total_sz: '0.00018',
        avg_px: '80394.0',
        notional: '14.47',
        leverage_setting: '10.00',
        fee: '0.000463',
        fee_token: 'USDC',
        closed_pnl: '0.0',
        tids: ['639964898189202', '639964898189203'],
        oids: ['595226986632'],
        event_at: 1_793_856_076,
        timestamp: '1793856076',
        displayInfo: displayInfo({ type: 'firefly', socialId: FIREFLY_UID, name: 'Firefly' }),
        ...overrides,
    } as unknown as PerpsActivity;
}

describe('Perps activity → hyperliquid-perp-trade', () => {
    test('round trip: adapter → producer → readLtp1Context', async () => {
        const input = toLtp1PerpTradeInput(perps());
        expect(input).not.toBeNull();
        const payload = await buildLtp1PerpTradePayload(input!);

        expect(readLtp1Context(payload.takeAttributes)).toEqual({
            type: 'hyperliquid-perp-trade',
            id: `hyperliquid:mainnet:trade:${TX_HASH.toLowerCase()}`,
            categories: ['derivatives/perpetuals'],
            marketId: 'hyperliquid:mainnet:perp:0',
            coin: 'BTC',
            user: '0x368a9c423d0ce3d9887950125b1db4bb306c1b7d',
            tid: '639964898189202',
            oid: '595226986632',
            side: 'B',
            dir: 'Open Long',
            px: '80394.0',
            sz: '0.00018',
            fee: '0.000463',
            feeToken: 'USDC',
            closedPnl: '0.0',
            priceQuote: 'iso4217:USD',
            // seconds, read back from the context's decimal string
            time: 1_793_856_076,
            leverage: 10,
            action: 'open',
            txHash: TX_HASH.toLowerCase(),
            creatorIdentities: {
                wallet: { senderWallet: '0x368a9c423d0ce3d9887950125b1db4bb306c1b7d' },
                identities: { platform: 'firefly', id: FIREFLY_UID, name: 'Firefly' },
            },
        });
        expect(payload.takeTags).toContain('ltp1/entity/BTC');
    });

    // Rows as the live feed returns them: `side` is the fill direction, so a close or reduction of a long is a sell.
    test.each([
        ['Open', 'long', 'Open Long', 'open', 'B'],
        ['Increased', 'long', 'Open Long', 'increased', 'B'],
        ['Reduced', 'short', 'Close Long', 'reduced', 'A'],
        ['Close', 'short', 'Close Long', 'close', 'A'],
        ['Flip', 'short', 'Long > Short', 'reversed', 'A'],
        ['Open', 'short', 'Open Short', 'open', 'A'],
        ['Increased', 'short', 'Open Short', 'increased', 'A'],
        ['Reduced', 'long', 'Close Short', 'reduced', 'B'],
        ['Close', 'long', 'Close Short', 'close', 'B'],
        ['Flip', 'long', 'Short > Long', 'reversed', 'B'],
    ])('%s with fill side %s (%s) publishes action %s and side %s', async (action, side, dir, ltp1Action, fillSide) => {
        const input = toLtp1PerpTradeInput(perps({ action, side, dir }));
        expect(input).toMatchObject({ action: ltp1Action, side: fillSide, dir });
        const context = readLtp1Context((await buildLtp1PerpTradePayload(input!)).takeAttributes);
        expect(context).toMatchObject({ action: ltp1Action, side: fillSide, dir });
    });

    test('an unknown action is left out rather than guessed', () => {
        expect(toLtp1PerpTradeInput(perps({ action: 'Liquidated' }))).not.toHaveProperty('action');
    });

    test('maps the executed direction onto the Hyperliquid fill side', () => {
        expect(toLtp1PerpTradeInput(perps({ side: 'short', dir: 'Close Long' }))?.side).toBe('A');
        expect(toLtp1PerpTradeInput(perps({ side: 'flat' }))).toBeNull();
    });

    test('keeps only a whole positive leverage', () => {
        expect(toLtp1PerpTradeInput(perps({ leverage_setting: '2.5' }))).not.toHaveProperty('leverage');
        expect(toLtp1PerpTradeInput(perps({ leverage_setting: '' }))).not.toHaveProperty('leverage');
        expect(toLtp1PerpTradeInput(perps({ leverage_setting: '0' }))).not.toHaveProperty('leverage');
        expect(toLtp1PerpTradeInput(perps({ leverage_setting: '20.00' }))?.leverage).toBe(20);
    });

    test('normalizes exponent numbers into decimal strings', () => {
        const input = toLtp1PerpTradeInput(perps({ total_sz: '1e-7', fee: '-2e-3' }));
        expect(input?.sz).toBe('0.0000001');
        expect(input?.fee).toBe('-0.002');
    });

    test('hidden without a nonzero hash, the asset index, fill ids or the fee token', () => {
        expect(toLtp1PerpTradeInput(perps({ hash: ZERO_HASH, tx_key: 'tid:639964898189202' }))).toBeNull();
        expect(toLtp1PerpTradeInput(perps({ hash: '0x1234' }))).toBeNull();
        expect(toLtp1PerpTradeInput(perps({ asset: undefined }))).toBeNull();
        expect(toLtp1PerpTradeInput(perps({ asset: '01' }))).toBeNull();
        expect(toLtp1PerpTradeInput(perps({ tids: [] }))).toBeNull();
        expect(toLtp1PerpTradeInput(perps({ oids: undefined }))).toBeNull();
        expect(toLtp1PerpTradeInput(perps({ fee_token: undefined }))).toBeNull();
        expect(toLtp1PerpTradeInput(perps({ event_at: 0 }))).toBeNull();
    });

    test('HIP-3 asset ids pass through as the global index', () => {
        expect(toLtp1PerpTradeInput(perps({ coin: 'xyz:XYZ100', asset: '110000' }))?.assetIndex).toBe(110000);
    });
});

// ---- Swap ---------------------------------------------------------------------------

function swapToken(overrides: Partial<SwapToken> = {}): SwapToken {
    return {
        logo: '',
        symbol: 'USDC',
        name: 'USD Coin',
        amount_usd: '500.2',
        amount_num: '500.2',
        amount_str: '500200000',
        decimal: 6,
        price: '1',
        history_price: '1',
        address: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
        ...overrides,
    };
}

function swap(overrides: Partial<SwapActivity> = {}) {
    return {
        owner: OWNER,
        chain_id: 1,
        tx_status: 'success',
        error_msg: '',
        hash: TX_HASH,
        router_address: '0xE592427A0AEce92De3Edee1F18E0157C05861564',
        dex_name: 'Uniswap V3',
        dex_logo: '',
        timestamp: '1793856076',
        block_number: '1',
        from_token: swapToken({
            symbol: 'WETH',
            name: 'Wrapped Ether',
            decimal: 18,
            amount_str: '1259130852100000000',
            amount_num: '1.2591308521',
            history_price: '2000',
            address: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2',
        }),
        to_token: swapToken(),
        type: 'buy',
        target_token: swapToken(),
        source: '',
        like_count: 0,
        is_like: false,
        is_repost: false,
        is_cross_chain: false,
        repost_count: 0,
        to_chain_id: 1,
        displayInfo: displayInfo({ type: WatchType.Wallet, handle: 'thefireflyapp.eth', id: OWNER }),
        ...overrides,
    } as SwapActivity;
}

describe('Swap activity → token-swap', () => {
    test('round trip: adapter → producer → readLtp1Context', async () => {
        const input = toLtp1TokenSwapInput(swap());
        expect(input).not.toBeNull();
        const payload = await buildLtp1TokenSwapPayload(input!);

        expect(readLtp1Context(payload.takeAttributes)).toEqual({
            type: 'token-swap',
            id: `eip155:1/tx:${TX_HASH.toLowerCase()}`,
            platform: 'uniswap-v3',
            categories: ['defi/swap'],
            network: 'eip155:1',
            fromAsset: {
                assetId: 'eip155:1/erc20:0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2',
                name: 'Wrapped Ether',
                symbol: 'WETH',
                decimals: 18,
                quantity: { raw: '1259130852100000000', decimals: 18, display: '1.2591308521' },
            },
            toAsset: {
                assetId: 'eip155:1/erc20:0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
                name: 'USD Coin',
                symbol: 'USDC',
                decimals: 6,
                quantity: { raw: '500200000', decimals: 6, display: '500.2' },
            },
            side: 'buy',
            txType: 'swap',
            txHash: TX_HASH.toLowerCase(),
            // the bought token's fill price × amount, as the cell's sentence shows it
            usdValue: '500.2',
            timestamp: 1_793_856_076,
            executionPlatform: { chain: '1', address: '0xe592427a0aece92de3edee1f18e0157c05861564' },
            creatorIdentities: {
                wallet: { senderWallet: OWNER },
                identities: { platform: 'ens', id: 'thefireflyapp.eth' },
            },
        });
        expect(payload.takeTags).toEqual(
            expect.arrayContaining([
                'ltp1/fromAsset/symbol/weth',
                'ltp1/toAsset/symbol/usdc',
                'ltp1/platform/uniswap-v3',
                'ltp1/type/token-swap',
            ]),
        );
    });

    test('a sell is valued on the token sold; unknown values are omitted, not zero', () => {
        expect(toLtp1TokenSwapInput(swap({ type: 'sell' }))?.usdValue).toBe('2518.2617042');
        const unknown = toLtp1TokenSwapInput(
            swap({ target_token: swapToken({ history_price: null, amount_usd: '0' }) }),
        );
        expect(unknown).not.toHaveProperty('usdValue');
    });

    test('a cross-chain swap is a bridge with its destination asset on the destination chain', async () => {
        const input = toLtp1TokenSwapInput(
            swap({
                type: 'swap',
                is_cross_chain: true,
                to_chain_id: 8453,
                to_token: swapToken({ address: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913' }),
            }),
        );
        expect(input).toMatchObject({ category: 'bridge', txType: 'bridge', side: 'swap', chainId: 1 });
        expect(input?.toAsset.assetId).toBe('eip155:8453/erc20:0x833589fcd6edb6e08f4c7c32d4f71b54bda02913');
        const payload = await buildLtp1TokenSwapPayload(input!);
        expect(payload.takeTags).toEqual(expect.arrayContaining(['ltp1/network/1', 'ltp1/network/8453']));
        expect(readLtp1Context(payload.takeAttributes)?.type).toBe('token-swap');
    });

    describe('native coins (eip155:<chain>/slip44:60, as Android writes them)', () => {
        const NATIVE_PLACEHOLDER = '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE';
        // The feed's own labels; the context takes the chain's native metadata instead.
        const native = (overrides: Partial<SwapToken> = {}) =>
            swapToken({
                symbol: 'WRONG',
                name: 'Feed label',
                decimal: 18,
                amount_str: '1500000000000000000',
                amount_num: '1.5',
                address: NATIVE_PLACEHOLDER,
                ...overrides,
            });

        test('Ethereum mainnet ETH', async () => {
            const input = toLtp1TokenSwapInput(swap({ from_token: native() }));
            expect(input?.fromAsset).toEqual({
                assetId: 'eip155:1/slip44:60',
                name: 'Ether',
                symbol: 'ETH',
                decimals: 18,
                rawQuantity: '1500000000000000000',
                displayQuantity: '1.5',
            });
            const payload = await buildLtp1TokenSwapPayload(input!);
            const context = readLtp1Context(payload.takeAttributes);
            expect(context?.type === 'token-swap' && context.fromAsset.assetId).toBe('eip155:1/slip44:60');
        });

        test.each([
            [8453, 'Ether', 'ETH'],
            [56, 'BNB', 'BNB'],
        ])('the native coin of chain %i keeps coin type 60 and its own labels', async (chainId, name, symbol) => {
            const input = toLtp1TokenSwapInput(
                swap({ chain_id: chainId, to_chain_id: chainId, to_token: native({ address: '' }) }),
            );
            expect(input?.toAsset).toMatchObject({
                assetId: `eip155:${chainId}/slip44:60`,
                name,
                symbol,
                decimals: 18,
            });
            const payload = await buildLtp1TokenSwapPayload(input!);
            const context = readLtp1Context(payload.takeAttributes);
            expect(context?.type === 'token-swap' && context.toAsset.assetId).toBe(`eip155:${chainId}/slip44:60`);
            expect(payload.takeTags).toContain(`ltp1/network/${chainId}`);
        });

        test('a bridge with the native coin on both sides keeps each chain', async () => {
            const input = toLtp1TokenSwapInput(
                swap({
                    type: 'swap',
                    chain_id: 1,
                    to_chain_id: 56,
                    is_cross_chain: true,
                    from_token: native(),
                    to_token: native({ address: '0x0000000000000000000000000000000000000000' }),
                }),
            );
            expect(input).toMatchObject({ category: 'bridge', txType: 'bridge' });
            expect(input?.fromAsset).toMatchObject({ assetId: 'eip155:1/slip44:60', symbol: 'ETH' });
            expect(input?.toAsset).toMatchObject({ assetId: 'eip155:56/slip44:60', symbol: 'BNB' });
            const payload = await buildLtp1TokenSwapPayload(input!);
            expect(payload.takeTags).toEqual(
                expect.arrayContaining([
                    'ltp1/fromAsset/symbol/eth',
                    'ltp1/toAsset/symbol/bnb',
                    'ltp1/network/1',
                    'ltp1/network/56',
                ]),
            );
            expect(readLtp1Context(payload.takeAttributes)?.type).toBe('token-swap');
        });

        test('hidden on a chain web does not know, or when the amount is not in the native decimals', () => {
            // Solana's chain id in the swap feed is not an EVM chain web supports.
            expect(
                toLtp1TokenSwapInput(swap({ to_chain_id: 501, is_cross_chain: true, to_token: native() })),
            ).toBeNull();
            expect(toLtp1TokenSwapInput(swap({ from_token: native({ decimal: 9 }) }))).toBeNull();
        });
    });

    test('hidden for intents, failed or non-EVM swaps and unreadable amounts', () => {
        expect(toLtp1TokenSwapInput(swap({ is_intent: true }))).toBeNull();
        expect(toLtp1TokenSwapInput(swap({ intent_status: 1 }))).toBeNull();
        expect(toLtp1TokenSwapInput(swap({ tx_status: 'fail' }))).toBeNull();
        expect(toLtp1TokenSwapInput(swap({ hash: '5VERv8NMvzbJMEkV8xnrLkEaWRtSz9CosKDYjCJjBRnb' }))).toBeNull();
        expect(
            toLtp1TokenSwapInput(
                swap({ to_token: swapToken({ address: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v' }) }),
            ),
        ).toBeNull();
        expect(toLtp1TokenSwapInput(swap({ to_token: swapToken({ amount_str: '500.2' }) }))).toBeNull();
        expect(toLtp1TokenSwapInput(swap({ to_token: swapToken({ symbol: '0xabc' }) }))).toBeNull();
        expect(toLtp1TokenSwapInput(swap({ from_token: null }))).toBeNull();
    });

    test('drops a missing router and an unknown time', () => {
        const input = toLtp1TokenSwapInput(swap({ router_address: '', timestamp: '' }));
        expect(input).not.toHaveProperty('executionPlatform');
        expect(input).not.toHaveProperty('timestamp');
    });
});

describe('toLtp1PlatformSlug', () => {
    test('slugifies DEX names and drops the unusable ones', () => {
        expect(toLtp1PlatformSlug('Uniswap V3')).toBe('uniswap-v3');
        expect(toLtp1PlatformSlug('PancakeSwap.v3')).toBe('pancakeswap-v3');
        expect(toLtp1PlatformSlug('1inch')).toBe('1inch');
        expect(toLtp1PlatformSlug('')).toBeUndefined();
        expect(toLtp1PlatformSlug('0xdef1')).toBeUndefined();
        expect(toLtp1PlatformSlug('聚合器')).toBeUndefined();
    });
});
