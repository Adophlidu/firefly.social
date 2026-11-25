import { MetadataAttributeType, Source } from '@dimensiondev/enums';
import { LTP1_SPEC_EXAMPLES } from '@tests/fixtures/ltp1SpecExamples.js';
import { describe, expect, test } from 'vitest';

import { LTP1_CONTEXT_ATTRIBUTE_KEY, ltp1TokenEnvelope } from '#/helpers/ltp1.js';
import { type Ltp1Context, readLtp1Context } from '#/helpers/ltp1Contexts.js';
import {
    formatLtp1PlatformName,
    isFireflyLensAppPost,
    isTakeAboutTarget,
    readTakeContext,
    readTakeDetailContext,
    resolveLtp1AssetAddress,
    resolveLtp1EvmChainId,
    resolveLtp1SwapKind,
    resolvePerpsTradeAction,
    resolvePerpsTradeDirection,
    resolvePerpsTradeFromDirection,
    resolvePerpsTradeNotional,
    toLtp1SwapSentence,
    toPerpsSparklineRecords,
} from '#/helpers/ltp1Takes.js';
import type { MetadataAttribute } from '#/providers/lens/metadata/Base.js';
import type { Post } from '#/providers/types/SocialMedia.js';

const FIREFLY_APP = '0x2F205D5bbDB60c170adF81Fb6C0F2F79331f3fAE';

function attributes(envelope: unknown): MetadataAttribute[] {
    return [{ key: LTP1_CONTEXT_ATTRIBUTE_KEY, type: MetadataAttributeType.JSON, value: JSON.stringify(envelope) }];
}

function post(envelope: unknown, app = FIREFLY_APP, source = Source.Lens) {
    return {
        source,
        sendFrom: { displayName: 'Firefly', name: 'Firefly', id: app },
        metadata: { attributes: attributes(envelope), content: null },
    } as unknown as Post;
}

function context<T extends Ltp1Context['type']>(envelope: unknown, type: T) {
    const parsed = readLtp1Context(attributes(envelope));
    if (parsed?.type !== type) throw new Error(`fixture is not a ${type}`);
    return parsed as Extract<Ltp1Context, { type: T }>;
}

const TOKEN_ENVELOPE = ltp1TokenEnvelope({
    assetId: 'eip155:1/erc20:0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
    network: 'eip155:1',
    kind: 'fungible-token',
    standard: 'erc20',
    name: 'USD Coin',
    symbol: 'USDC',
    decimals: 6,
});

describe('readTakeContext', () => {
    test('reads the context of a Firefly app Lens post, app address in any casing', () => {
        expect(readTakeContext(post(LTP1_SPEC_EXAMPLES.s8_9_1.envelope))?.type).toBe('polymarket-market');
        expect(readTakeContext(post(LTP1_SPEC_EXAMPLES.s8_9_1.envelope, FIREFLY_APP.toLowerCase()))).not.toBeNull();
    });

    test('ignores other apps, other sources and posts without a readable context', () => {
        expect(readTakeContext(post(LTP1_SPEC_EXAMPLES.s8_9_1.envelope, '0x' + '1'.repeat(40)))).toBeNull();
        expect(readTakeContext(post(LTP1_SPEC_EXAMPLES.s8_9_1.envelope, FIREFLY_APP, Source.Farcaster))).toBeNull();
        expect(readTakeContext(post({ version: '1.0', contexts: [{ type: 'unknown' }] }))).toBeNull();
        expect(isFireflyLensAppPost({ source: Source.Lens, sendFrom: undefined })).toBe(false);
    });
});

describe('readTakeDetailContext', () => {
    test('presents a Take only while the Takes switch is on', () => {
        expect(readTakeDetailContext(post(LTP1_SPEC_EXAMPLES.s8_9_1.envelope), true)?.type).toBe('polymarket-market');
        expect(readTakeDetailContext(post(LTP1_SPEC_EXAMPLES.s8_9_1.envelope), false)).toBeNull();
    });

    test('a plain Lens post (no context, or another app) stays a normal post', () => {
        expect(readTakeDetailContext(post(LTP1_SPEC_EXAMPLES.s8_9_1.envelope, '0x' + '2'.repeat(40)), true)).toBeNull();
        expect(readTakeDetailContext(post({ version: '1.0', contexts: [] }), true)).toBeNull();
    });
});

describe('isTakeAboutTarget', () => {
    const market = context(LTP1_SPEC_EXAMPLES.s8_9_1.envelope, 'polymarket-market');
    const perps = context(LTP1_SPEC_EXAMPLES.s8_9_5.envelope, 'hyperliquid-perp-market');
    const token = context(TOKEN_ENVELOPE, 'onchain-asset');
    const trade = context(LTP1_SPEC_EXAMPLES.s8_9_8.envelope, 'hyperliquid-perp-trade');

    test('matches market and asset contexts against their own page only', () => {
        expect(isTakeAboutTarget(market, { type: 'polymarket-event', eventId: '31552' })).toBe(true);
        expect(isTakeAboutTarget(market, { type: 'polymarket-event', eventId: '1' })).toBe(false);
        expect(isTakeAboutTarget(perps, { type: 'perps-market', coin: 'BTC' })).toBe(true);
        expect(isTakeAboutTarget(perps, { type: 'token', assetId: 'BTC' })).toBe(false);
        expect(isTakeAboutTarget(token, { type: 'token', assetId: token.asset.assetId })).toBe(true);
        expect(isTakeAboutTarget(market, undefined)).toBe(false);
    });

    test('trade Takes always keep their trade row', () => {
        expect(isTakeAboutTarget(trade, { type: 'perps-market', coin: 'BTC' })).toBe(false);
    });
});

describe('perps trade wording', () => {
    test.each([
        ['Open Long', 'Open', 'long'],
        ['Close Short', 'Close', 'short'],
        ['Long > Short', null, 'short'],
        ['Buy', null, null],
        ['', null, null],
    ] as const)('%s', (dir, action, direction) => {
        expect(resolvePerpsTradeAction({ dir })).toBe(action);
        expect(resolvePerpsTradeDirection(dir)).toBe(direction);
    });

    test('the context action wins over dir and uses the activity feed values', () => {
        expect(resolvePerpsTradeAction({ action: 'increased', dir: 'Open Long' })).toBe('Increased');
        expect(resolvePerpsTradeAction({ action: 'reduced', dir: 'Close Long' })).toBe('Reduced');
        expect(resolvePerpsTradeAction({ action: 'reversed', dir: 'Long > Short' })).toBe('Flip');
        expect(resolvePerpsTradeAction({ action: 'open', dir: '' })).toBe('Open');
        expect(resolvePerpsTradeAction({ action: 'close', dir: 'Open Long' })).toBe('Close');
    });

    test('the side before a reversal', () => {
        expect(resolvePerpsTradeFromDirection('Long > Short')).toBe('long');
        expect(resolvePerpsTradeFromDirection('short>long')).toBe('short');
        expect(resolvePerpsTradeFromDirection('Open Long')).toBeNull();
    });

    test('notional is px × |sz|', () => {
        expect(resolvePerpsTradeNotional('80394.0', '0.00018')).toBe('14.47092');
        expect(resolvePerpsTradeNotional('100', '-2')).toBe('200');
        expect(resolvePerpsTradeNotional('x', '1')).toBeNull();
    });
});

describe('token swap sentence', () => {
    const sell = context(LTP1_SPEC_EXAMPLES.s8_9_15.envelope, 'token-swap');

    test('a sell targets the from asset and names the DEX', () => {
        const { activity, presentation } = toLtp1SwapSentence(sell);
        expect(presentation.kind).toBe('sell');
        expect(presentation.targetToken?.symbol).toBe('WETH');
        expect(presentation.targetChainId).toBe(1);
        expect(activity.dex_name).toBe('Uniswap V3');
        expect(activity.to_token.address).toBe('0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48');
    });

    test('prices the target token from usd_value', () => {
        const { presentation } = toLtp1SwapSentence({ ...sell, usdValue: '1000' });
        expect(Number(presentation.targetToken?.history_price)).toBeCloseTo(1000 / 4.758962583157761, 6);
        expect(toLtp1SwapSentence(sell).presentation.targetToken?.history_price).toBeNull();
    });

    test('kind follows side, a bridge txType wins', () => {
        expect(resolveLtp1SwapKind({ side: 'BUY', txType: 'swap' })).toBe('buy');
        expect(resolveLtp1SwapKind({ side: 'swap', txType: 'bridge' })).toBe('bridge');
        expect(resolveLtp1SwapKind({ side: '', txType: '' })).toBe('swap');
    });
});

describe('asset ids', () => {
    test('chain and address', () => {
        expect(resolveLtp1EvmChainId('eip155:8453/erc20:0xabc')).toBe(8453);
        expect(resolveLtp1EvmChainId('solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp/token:Mint')).toBeNull();
        expect(resolveLtp1AssetAddress('eip155:1/erc20:0xabc')).toBe('0xabc');
        expect(resolveLtp1AssetAddress('solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp/token:Mint')).toBe('Mint');
        expect(resolveLtp1AssetAddress('eip155:1/slip44:60')).toBeNull();
    });

    test('platform label', () => {
        expect(formatLtp1PlatformName('uniswap-v3')).toBe('Uniswap V3');
        expect(formatLtp1PlatformName(undefined)).toBe('');
    });
});

test('toPerpsSparklineRecords drops unparsable candles', () => {
    expect(
        toPerpsSparklineRecords([
            { t: 1, c: '10.5' },
            { t: 2, c: 'x' },
        ]),
    ).toEqual([{ date: 1, value: 10.5 }]);
});
