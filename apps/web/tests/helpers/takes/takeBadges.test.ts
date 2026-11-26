import type { TokenAsset } from '@dimensiondev/types/firefly';
import { describe, expect, test } from 'vitest';

import { buildLpt1PositionAttributes, buildLpt1ReplyTags } from '#/helpers/lpt1.js';
import type { Ltp1Context } from '#/helpers/ltp1/contexts.js';
import {
    formatTakeBadgeUsd,
    matchTakePerpsPosition,
    matchTakeTokenHolding,
    pickTakeAuthorWallets,
    readTakeBadgeSnapshot,
    resolveHyperliquidDex,
    resolveTakeBadgeSource,
    resolveTakeBadgeTarget,
    resolveTakeTokenBadge,
    selectTakePolymarketPositions,
    type TakeBadgeTarget,
} from '#/helpers/takes/takeBadges.js';
import type { WalletProfileInfo } from '#/providers/types/Firefly.js';
import type { Post } from '#/providers/types/SocialMedia.js';

const USDC = '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48';
const WALLET = '0x3f132677d34013805b2bd041704d98ae8266c755';
const MARKET = { id: '31552', slug: 's', title: 't', icon: '', version: 'v1', gameId: '' };

function asset(assetId: string): Ltp1Context {
    return {
        type: 'onchain-asset',
        id: assetId,
        categories: [],
        network: '',
        asset: { kind: 'fungible-token', standard: 'erc20', assetId, name: 'X' },
    };
}

function tokenAsset(overrides: Partial<TokenAsset>): TokenAsset {
    return {
        chainIndex: '1',
        name: 'USD Coin',
        symbol: 'USDC',
        decimals: '6',
        tokenLogoUrl: '',
        tokenAddress: USDC,
        address: WALLET,
        balance: '12.5',
        tokenPrice: '1',
        tokenType: '1',
        isRiskToken: false,
        ...overrides,
    };
}

describe('resolveTakeBadgeTarget', () => {
    test('maps each context family to its target; swaps get none', () => {
        expect(resolveTakeBadgeTarget({ type: 'polymarket-market', id: 'x', categories: [], market: MARKET })).toEqual({
            family: 'polymarket',
            eventId: '31552',
        });
        expect(
            resolveTakeBadgeTarget({
                type: 'hyperliquid-perp-market',
                id: 'x',
                categories: [],
                assetIndex: 0,
                coin: 'xyz:XYZ100',
            }),
        ).toEqual({ family: 'perps', coin: 'xyz:XYZ100' });
        expect(resolveTakeBadgeTarget(asset(`eip155:8453/erc20:${USDC}`))).toEqual({
            family: 'token',
            chainId: 8453,
            address: USDC,
        });
        expect(resolveTakeBadgeTarget(asset('eip155:1/slip44:60'))).toEqual({
            family: 'token',
            chainId: 1,
            address: null,
        });
        expect(
            resolveTakeBadgeTarget(
                asset('solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp/token:So11111111111111111111111111111111111111112'),
            ),
        ).toEqual({ family: 'token', chainId: 501, address: 'So11111111111111111111111111111111111111112' });
        // The context's symbol is the identity a token snapshot is checked against.
        expect(
            resolveTakeBadgeTarget({
                ...asset('eip155:1/slip44:60'),
                asset: {
                    kind: 'native',
                    standard: 'slip44',
                    assetId: 'eip155:1/slip44:60',
                    name: 'Ether',
                    symbol: 'ETH',
                },
            } as Ltp1Context),
        ).toEqual({ family: 'token', chainId: 1, address: null, symbol: 'ETH' });
        // Bitcoin has no Firefly wallet to read.
        expect(resolveTakeBadgeTarget(asset('bip122:000000000019d6689c085ae165831e93/slip44:0'))).toBeNull();
        expect(
            resolveTakeBadgeTarget({ type: 'token-swap' } as Extract<Ltp1Context, { type: 'token-swap' }>),
        ).toBeNull();
    });
});

describe('pickTakeAuthorWallets', () => {
    test('takes the first Privy wallet of each kind only', () => {
        const profile = {
            walletProfiles: [
                { address: '0xAAA', dataSource: null },
                { address: '0xBBB', dataSource: 'particle' },
                { address: '0xCcC', dataSource: 'Privy' },
                { address: '0xDDD', dataSource: 'privy' },
            ],
            solanaWalletProfiles: [{ address: 'SoLanaPrivy', dataSource: 'privy' }],
        } as unknown as WalletProfileInfo;
        expect(pickTakeAuthorWallets(profile)).toEqual({ evm: '0xccc', solana: 'SoLanaPrivy' });
    });

    test('is null without a profile or without any Privy wallet', () => {
        expect(pickTakeAuthorWallets(null)).toBeNull();
        expect(
            pickTakeAuthorWallets({
                walletProfiles: [{ address: '0xAAA', dataSource: null }],
                solanaWalletProfiles: [],
            } as unknown as WalletProfileInfo),
        ).toBeNull();
    });
});

describe('selectTakePolymarketPositions', () => {
    test('keeps the event, drops redeemable rows and sorts by value', () => {
        const positions = selectTakePolymarketPositions(
            [
                { eventId: '31552', outcome: 'Over', outcomeIndex: 0, currentValue: 50, conditionId: 'a' },
                { eventId: '31552', outcome: 'ENG', outcomeIndex: 1, currentValue: 100, conditionId: 'b' },
                { eventId: '31552', outcome: 'Yes', outcomeIndex: 0, currentValue: 900, redeemable: true },
                { eventId: '999', outcome: 'No', outcomeIndex: 1, currentValue: 1000 },
            ],
            '31552',
        );
        expect(positions.map((p) => p.outcome)).toEqual(['ENG', 'Over']);
    });

    test('drops positions worth nothing or dust, so they show no badge and fail the positions filter', () => {
        const positions = selectTakePolymarketPositions(
            [
                { eventId: '1', outcome: 'Yes', outcomeIndex: 0, currentValue: 0, conditionId: 'a' },
                { eventId: '1', outcome: 'No', outcomeIndex: 1, currentValue: 0.005, conditionId: 'b' },
                { eventId: '1', outcome: 'Over', outcomeIndex: 0, currentValue: 0.02, conditionId: 'c' },
            ],
            '1',
        );
        expect(positions.map((p) => p.conditionId)).toEqual(['c']);
        expect(selectTakePolymarketPositions([{ eventId: '1', outcome: 'Yes', currentValue: 0 }], '1')).toEqual([]);
    });
});

describe('matchTakePerpsPosition', () => {
    const row = (coin: string, szi: string, leverage?: number) => ({
        position: { coin, szi, positionValue: '7000.4', leverage: leverage ? { value: leverage } : undefined },
    });

    test('reads long and short, case-insensitively and with dex names', () => {
        expect(matchTakePerpsPosition([row('BTC', '0.1', 10)], 'btc')).toEqual({
            side: 'long',
            leverage: 10,
            value: 7000.4,
        });
        expect(matchTakePerpsPosition([row('xyz:XYZ100', '-2', 40)], 'XYZ:xyz100')?.side).toBe('short');
    });

    test('skips positions without size or leverage', () => {
        expect(matchTakePerpsPosition([row('BTC', '0', 10)], 'BTC')).toBeNull();
        expect(matchTakePerpsPosition([row('BTC', '1')], 'BTC')).toBeNull();
        expect(matchTakePerpsPosition([row('ETH', '1', 5)], 'BTC')).toBeNull();
    });

    test('resolves the dex of a coin', () => {
        expect(resolveHyperliquidDex('BTC')).toBe('');
        expect(resolveHyperliquidDex('xyz:XYZ100')).toBe('xyz');
    });
});

describe('matchTakeTokenHolding', () => {
    test('matches contract tokens on the chain and wallet', () => {
        const holding = matchTakeTokenHolding(
            [tokenAsset({ chainIndex: '8453' }), tokenAsset({ tokenAddress: USDC.toUpperCase().replace('0X', '0x') })],
            { family: 'token', chainId: 1, address: USDC },
            WALLET,
        );
        expect(holding).toEqual({ amount: '12.5', symbol: 'USDC', usdValue: 12.5 });
    });

    test('matches native coins by the placeholder address', () => {
        const holding = matchTakeTokenHolding(
            [tokenAsset({ tokenAddress: '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee', symbol: 'ETH', tokenPrice: '' })],
            { family: 'token', chainId: 1, address: null },
            WALLET,
        );
        expect(holding).toEqual({ amount: '12.5', symbol: 'ETH', usdValue: null });
    });

    test('is null for a zero balance or another wallet', () => {
        const target = { family: 'token', chainId: 1, address: USDC } as const;
        expect(matchTakeTokenHolding([tokenAsset({ balance: '0' })], target, WALLET)).toBeNull();
        expect(
            matchTakeTokenHolding([tokenAsset({})], target, '0x0000000000000000000000000000000000000001'),
        ).toBeNull();
    });
});

describe('badge text', () => {
    test('formats dollars: whole from $1, cents below, <$0.01 for dust', () => {
        expect(formatTakeBadgeUsd(5000.4)).toBe('$5,000');
        expect(formatTakeBadgeUsd(0.456)).toBe('$0.46');
        expect(formatTakeBadgeUsd(0.004)).toBe('<$0.01');
    });

    test('a token worth $1+ shows its value, anything else its amount', () => {
        expect(resolveTakeTokenBadge({ amount: '8000', symbol: 'usdc', usdValue: 8000 })).toEqual({
            tone: 'positive',
            text: '$8,000',
        });
        expect(resolveTakeTokenBadge({ amount: '0.5', symbol: 'usdc', usdValue: 0.5 })).toEqual({
            tone: 'neutral',
            text: '0.5 USDC',
        });
        expect(resolveTakeTokenBadge({ amount: '1200', symbol: 'pepe', usdValue: null })).toEqual({
            tone: 'neutral',
            text: '1,200 PEPE',
        });
    });
});

describe('resolveTakeBadgeSource', () => {
    test('live wins once loaded, and "holds nothing" hides a stale snapshot', () => {
        expect(resolveTakeBadgeSource({ status: 'loaded', data: {} }, true)).toBe('live');
        expect(resolveTakeBadgeSource({ status: 'loaded', data: null }, true)).toBe('none');
    });

    test('the snapshot stands in only while pending or after a failed lookup', () => {
        for (const status of ['pending', 'error'] as const) {
            expect(resolveTakeBadgeSource({ status }, true)).toBe('snapshot');
            expect(resolveTakeBadgeSource({ status }, false)).toBe('none');
        }
    });

    test('an author without a Firefly wallet gets no badge, whatever the snapshot claims', () => {
        expect(resolveTakeBadgeSource({ status: 'no-wallet' }, true)).toBe('none');
        expect(resolveTakeBadgeSource({ status: 'no-wallet' }, false)).toBe('none');
    });
});

describe('readTakeBadgeSnapshot', () => {
    function post(attributes: Array<{ key: string; value: string }>, tags: string[] = []) {
        return { metadata: { tags, attributes } } as unknown as Pick<Post, 'metadata'>;
    }
    function fireflyPosition(value: object) {
        return { key: 'firefly.position', value: JSON.stringify(value) };
    }
    const PERPS = { schema: 1, kind: 'perps', coin: 'BTC', leverage: 10, side: 'long', usdValue: 7000 };
    const TOKEN = { schema: 1, kind: 'token', symbol: 'usdc', amount: 8000, usdValue: 7996 };
    const POLYMARKET = { conditionId: '0xabc', outcome: 'Over', outcomeIndex: 0, shares: 2, price: 0.2 };

    const BTC: TakeBadgeTarget = { family: 'perps', coin: 'BTC' };
    const USDC_TARGET: TakeBadgeTarget = { family: 'token', chainId: 1, address: USDC, symbol: 'USDC' };
    const EVENT: TakeBadgeTarget = {
        family: 'polymarket',
        eventId: '31552',
        markets: [
            { id: '501', conditionId: '0xabc' },
            { id: '502', conditionId: '0xdef', originalMoneylineMarkets: [{ id: '503', conditionId: '0x123' }] },
        ],
    };

    test('reads the firefly.position snapshot per family', () => {
        // No `type` on the attributes: the Lens API returns them without one.
        const perps = post([fireflyPosition(PERPS)]);
        expect(readTakeBadgeSnapshot(perps, BTC)).toEqual({
            family: 'perps',
            position: { side: 'long', leverage: 10, value: 7000 },
        });
        expect(readTakeBadgeSnapshot(perps, USDC_TARGET)).toBeNull();
        expect(readTakeBadgeSnapshot(perps, EVENT)).toBeNull();

        const token = post([fireflyPosition(TOKEN)]);
        expect(readTakeBadgeSnapshot(token, USDC_TARGET)).toEqual({
            family: 'token',
            holding: { amount: '8000', symbol: 'usdc', usdValue: 7996 },
        });
        expect(readTakeBadgeSnapshot(token, BTC)).toBeNull();
    });

    test('a perps snapshot must name the target coin', () => {
        const snapshot = (coin: string) => post([fireflyPosition({ ...PERPS, coin })]);
        expect(readTakeBadgeSnapshot(snapshot('BTC'), { family: 'perps', coin: 'ETH' })).toBeNull();
        // Case-insensitive, like the live match: `kPEPE` stays one coin.
        expect(readTakeBadgeSnapshot(snapshot('kpepe'), { family: 'perps', coin: 'kPEPE' })).not.toBeNull();
        expect(readTakeBadgeSnapshot(snapshot('PEPE'), { family: 'perps', coin: 'kPEPE' })).toBeNull();
        // Web snapshots a HIP-3 position by its base symbol.
        expect(readTakeBadgeSnapshot(snapshot('XYZ100'), { family: 'perps', coin: 'xyz:XYZ100' })).not.toBeNull();
        expect(readTakeBadgeSnapshot(snapshot('xyz:XYZ100'), { family: 'perps', coin: 'xyz:XYZ100' })).not.toBeNull();
        // A prefixed snapshot names its dex: another dex, or the main dex, is another market.
        expect(readTakeBadgeSnapshot(snapshot('abc:XYZ100'), { family: 'perps', coin: 'xyz:XYZ100' })).toBeNull();
        expect(readTakeBadgeSnapshot(snapshot('xyz:BTC'), BTC)).toBeNull();
    });

    test('a token snapshot must carry the target symbol', () => {
        const snapshot = (symbol: string) => post([fireflyPosition({ ...TOKEN, symbol })]);
        expect(readTakeBadgeSnapshot(snapshot('USDC'), USDC_TARGET)).not.toBeNull();
        expect(readTakeBadgeSnapshot(snapshot(' usdc '), USDC_TARGET)).not.toBeNull();
        expect(readTakeBadgeSnapshot(snapshot('PEPE'), USDC_TARGET)).toBeNull();
        // Native and wrapped are different assets.
        const eth: TakeBadgeTarget = { family: 'token', chainId: 1, address: null, symbol: 'ETH' };
        expect(readTakeBadgeSnapshot(snapshot('eth'), eth)).not.toBeNull();
        expect(readTakeBadgeSnapshot(snapshot('WETH'), eth)).toBeNull();
        // A target without a symbol cannot be checked.
        expect(readTakeBadgeSnapshot(snapshot('USDC'), { family: 'token', chainId: 1, address: USDC })).toBeNull();
    });

    test('a token amount is a plain decimal string, never exponent notation', () => {
        const snapshot = readTakeBadgeSnapshot(
            post([fireflyPosition({ ...TOKEN, amount: 1e-7, usdValue: 0.5 })]),
            USDC_TARGET,
        );
        expect(snapshot).toEqual({ family: 'token', holding: { amount: '0.0000001', symbol: 'usdc', usdValue: 0.5 } });
    });

    test('a dust or zero token holding is no snapshot', () => {
        expect(readTakeBadgeSnapshot(post([fireflyPosition({ ...TOKEN, usdValue: 0.001 })]), USDC_TARGET)).toBeNull();
        expect(
            readTakeBadgeSnapshot(post([fireflyPosition({ ...TOKEN, amount: 0, usdValue: 0 })]), USDC_TARGET),
        ).toBeNull();
        // The threshold itself is visible.
        expect(
            readTakeBadgeSnapshot(post([fireflyPosition({ ...TOKEN, usdValue: 0.01 })]), USDC_TARGET),
        ).not.toBeNull();
    });

    test('a malformed or kind-less firefly.position is no snapshot', () => {
        const { kind: _kind, ...withoutKind } = PERPS;
        expect(readTakeBadgeSnapshot(post([fireflyPosition(withoutKind)]), BTC)).toBeNull();
        expect(readTakeBadgeSnapshot(post([{ key: 'firefly.position', value: '{not json' }]), BTC)).toBeNull();
        expect(readTakeBadgeSnapshot(post([]), BTC)).toBeNull();
    });

    test('reads a legacy Polymarket position from attributes or tags', () => {
        const tags = buildLpt1ReplyTags({ ...POLYMARKET, marketId: '501' });
        expect(readTakeBadgeSnapshot(post(buildLpt1PositionAttributes(POLYMARKET), tags), EVENT)).toEqual({
            family: 'polymarket',
            position: expect.objectContaining({ conditionId: '0xabc', outcome: 'Over', outcomeIndex: 0 }),
        });
        // Tag-encoded positions carry the market id, index, shares and price only.
        expect(readTakeBadgeSnapshot(post([], tags), EVENT)).toEqual({
            family: 'polymarket',
            position: expect.objectContaining({ marketId: '501', outcomeIndex: 0, shares: 2, price: 0.2 }),
        });
        expect(readTakeBadgeSnapshot(post(buildLpt1PositionAttributes(POLYMARKET), tags), BTC)).toBeNull();
    });

    test('a legacy Polymarket position must be in the target event', () => {
        const withPosition = (position: typeof POLYMARKET & { marketId?: string }) =>
            post(buildLpt1PositionAttributes(position), buildLpt1ReplyTags(position));
        // A leg of a merged moneyline is in the event.
        expect(readTakeBadgeSnapshot(withPosition({ ...POLYMARKET, conditionId: '0x123' }), EVENT)).not.toBeNull();
        // Another event's market.
        expect(readTakeBadgeSnapshot(withPosition({ ...POLYMARKET, conditionId: '0x999' }), EVENT)).toBeNull();
        // The condition id decides over a market id that would match.
        expect(
            readTakeBadgeSnapshot(withPosition({ ...POLYMARKET, conditionId: '0x999', marketId: '501' }), EVENT),
        ).toBeNull();
        // Unknown markets (the event has not loaded) cannot be checked.
        expect(readTakeBadgeSnapshot(withPosition(POLYMARKET), { family: 'polymarket', eventId: '31552' })).toBeNull();
        // A tag-encoded position without a market id names nothing to check.
        expect(readTakeBadgeSnapshot(post([], buildLpt1ReplyTags(POLYMARKET)), EVENT)).toBeNull();
    });

    test('a Polymarket post without the position signal is no snapshot', () => {
        const attributes = buildLpt1PositionAttributes(POLYMARKET);
        expect(readTakeBadgeSnapshot(post(attributes, ['lpt1', 'lpt1/app/firefly']), EVENT)).toBeNull();
        expect(readTakeBadgeSnapshot(post(attributes), EVENT)).toBeNull();
        // The signal without any position data is no snapshot either.
        const signal = ['lpt1', 'lpt1/topic/polymarket', 'lpt1/topic/polymarket/position'];
        expect(readTakeBadgeSnapshot(post([], signal), EVENT)).toBeNull();
    });
});
