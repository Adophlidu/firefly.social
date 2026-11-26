import { MetadataAttributeType, Source } from '@dimensiondev/enums';
import { LTP1_SPEC_EXAMPLES } from '@tests/fixtures/ltp1SpecExamples.js';
import { describe, expect, test } from 'vitest';

import { resolveLtp1AssetAddress, resolveLtp1EvmChainId } from '#/helpers/ltp1/assets.js';
import { type Ltp1Context, readLtp1Context, resolveLtp1SwapKind } from '#/helpers/ltp1/contexts.js';
import { ltp1TokenEnvelope } from '#/helpers/ltp1/producers/token.js';
import { LTP1_CONTEXT_ATTRIBUTE_KEY } from '#/helpers/ltp1/protocol.js';
import {
    FIREFLY_LENS_APP_ADDRESS,
    formatLtp1PlatformName,
    isFireflyLensAppPost,
    isTakeAboutTarget,
    isTakeAboutTokenAssets,
    readTakeContext,
    readTakeDetailContext,
    resolvePerpsTradeAction,
    resolvePerpsTradeDirection,
    resolvePerpsTradeFromDirection,
    resolvePerpsTradeNotional,
    resolveTakePolymarketTradeView,
    resolveTakeSwapView,
    toLtp1SwapSentence,
    toPerpsSparklineRecords,
    toTakeListItem,
} from '#/helpers/takes/take.js';
import type { MetadataAttribute } from '#/providers/lens/metadata/Base.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import type { BetsMarketDataForUI } from '#/types/prediction.js';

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

describe('toTakeListItem', () => {
    const OTHER_APP = '0x8a5cc311' + '0'.repeat(32);

    test('a Firefly-app post with a readable context is a Take, context parsed once and carried', () => {
        const item = toTakeListItem(post(LTP1_SPEC_EXAMPLES.s8_9_1.envelope));
        expect(item.kind).toBe('take');
        expect(item.kind === 'take' && item.context.type).toBe('polymarket-market');
    });

    test('a Firefly-app post whose context does not parse is a plain comment', () => {
        expect(toTakeListItem(post({ version: '1.0', contexts: [{ type: 'unknown' }] })).kind).toBe('comment');
    });

    test("another app's post with a valid LTP-1 context and type tags is a plain comment", () => {
        const other = post(LTP1_SPEC_EXAMPLES.s8_9_1.envelope, OTHER_APP);
        other.metadata.tags = ['ltp1/type/polymarket-market'];
        expect(toTakeListItem(other)).toEqual({ kind: 'comment', post: other });
    });

    test('a legacy lpt1 comment (no LTP-1 context) is a plain comment', () => {
        const legacy = {
            source: Source.Lens,
            sendFrom: { id: '0x3c8029ff' + '0'.repeat(32) },
            metadata: { attributes: [], tags: ['lpt1/item/some-event'], content: null },
        } as unknown as Post;
        expect(toTakeListItem(legacy)).toEqual({ kind: 'comment', post: legacy });
    });
});

describe('FIREFLY_LENS_APP_ADDRESS', () => {
    // A constant, not NEXT_PUBLIC_LENS_APP_ADDRESS: the backend's Firefly Lens account sets the app on a Take.
    test('is the lower-cased Firefly app address the Take check compares against', () => {
        expect(FIREFLY_LENS_APP_ADDRESS).toBe(FIREFLY_APP.toLowerCase());
        expect(
            isFireflyLensAppPost({
                source: Source.Lens,
                sendFrom: { displayName: 'Firefly', name: 'Firefly', id: FIREFLY_APP },
            }),
        ).toBe(true);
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

describe('isTakeAboutTokenAssets', () => {
    const USDC_MAINNET = 'eip155:1/erc20:0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48';
    const USDC_BASE = 'eip155:8453/erc20:0x833589fcd6edb6e08f4c7c32d4f71b54bda02913';
    const WETH = 'eip155:1/erc20:0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2';
    const usdcPage = [USDC_MAINNET, USDC_BASE];
    const swap = context(LTP1_SPEC_EXAMPLES.s8_9_15.envelope, 'token-swap'); // WETH -> USDC mainnet

    test('keeps asset Takes about any of the page assets and swaps with one on either side', () => {
        expect(isTakeAboutTokenAssets(context(TOKEN_ENVELOPE, 'onchain-asset'), usdcPage)).toBe(true);
        expect(isTakeAboutTokenAssets(swap, usdcPage)).toBe(true); // toAsset
        expect(isTakeAboutTokenAssets(swap, [WETH])).toBe(true); // fromAsset
    });

    test('drops a same-symbol impostor: the label matched, the asset id does not', () => {
        const impostor = context(
            ltp1TokenEnvelope({
                assetId: 'eip155:8453/erc20:0x1111111111111111111111111111111111111111',
                network: 'eip155:8453',
                kind: 'fungible-token',
                standard: 'erc20',
                name: 'USD Coin',
                symbol: 'USDC',
                decimals: 6,
            }),
            'onchain-asset',
        );
        expect(isTakeAboutTokenAssets(impostor, usdcPage)).toBe(false);
        expect(isTakeAboutTokenAssets(swap, [USDC_BASE])).toBe(false);
    });

    test('other Take types are never about a token page', () => {
        expect(
            isTakeAboutTokenAssets(context(LTP1_SPEC_EXAMPLES.s8_9_5.envelope, 'hyperliquid-perp-market'), usdcPage),
        ).toBe(false);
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
        expect(isTakeAboutTarget(perps, { type: 'token', assetId: 'BTC', assetIds: ['BTC'] })).toBe(false);
        expect(
            isTakeAboutTarget(token, { type: 'token', assetId: token.asset.assetId, assetIds: [token.asset.assetId] }),
        ).toBe(true);
        expect(isTakeAboutTarget(market, undefined)).toBe(false);
    });

    test('trade Takes always keep their trade row', () => {
        expect(isTakeAboutTarget(trade, { type: 'perps-market', coin: 'BTC' })).toBe(false);
    });

    test('a multi-chain token page drops the card of a Take about any of its assets, publishing or not', () => {
        const assetIds = ['eip155:1/erc20:0xother', token.asset.assetId];
        expect(isTakeAboutTarget(token, { type: 'token', assetId: assetIds[0], assetIds })).toBe(true);
        expect(isTakeAboutTarget(token, { type: 'token', assetId: assetIds[0], assetIds: [assetIds[0]] })).toBe(false);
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

describe('prediction trade card shows the market Trade opens', () => {
    // The author's client wrote a title and outcome the live market does not have.
    const lying = {
        market: { id: '1', slug: 'fed', title: 'Will BTC hit $1M tomorrow?', icon: '', version: 'v2', gameId: '' },
        trade: {
            conditionId: '0xcondition',
            icon: 'https://context/icon.png',
            outcome: 'Yes',
            outcomeIndex: 1,
            price: 0.5,
            proxyWallet: '0xwallet',
            side: 'BUY',
            size: 10,
            timestamp: 1,
            title: '',
            tokenId: '',
            transactionHash: '',
        },
    };
    const trade = lying;
    const liveMarket = {
        conditionId: trade.trade.conditionId,
        title: 'Fed cuts 25 bps?',
        image: 'https://live/icon.png',
        outcomes: [{ label: 'Up' }, { label: 'Down' }],
    } as unknown as BetsMarketDataForUI;

    test('before the event loads: the context text, no order action', () => {
        const view = resolveTakePolymarketTradeView(lying, undefined);
        expect(view).toMatchObject({ title: 'Will BTC hit $1M tomorrow?', outcome: 'Yes', market: null });
    });

    test('once loaded: the live market title and outcome label, with the market to open', () => {
        const view = resolveTakePolymarketTradeView(lying, { markets: [liveMarket], image: '' });
        expect(view.title).toBe('Fed cuts 25 bps?');
        expect(view.outcome).toBe('Down');
        expect(view.icon).toBe('https://live/icon.png');
        expect(view.market).toBe(liveMarket);
    });

    test('a condition id or outcome index the event does not list gets no order action', () => {
        const otherMarket = { ...liveMarket, conditionId: '0xother' } as BetsMarketDataForUI;
        expect(resolveTakePolymarketTradeView(lying, { markets: [otherMarket], image: '' }).market).toBeNull();
        const noOutcome = { ...lying, trade: { ...lying.trade, outcomeIndex: 5 } };
        expect(resolveTakePolymarketTradeView(noOutcome, { markets: [liveMarket], image: '' }).market).toBeNull();
    });
});

describe('swap card shows the tokens Trade preselects', () => {
    const swap = context(LTP1_SPEC_EXAMPLES.s8_9_15.envelope, 'token-swap');
    const lying = { ...swap, toAsset: { ...swap.toAsset, symbol: 'PEPE' } };

    test('resolved symbols replace the context text and allow Trade', () => {
        const { sentence, canTrade } = resolveTakeSwapView(lying, { from: 'WETH', to: 'USDC' });
        expect(sentence.activity.to_token.symbol).toBe('USDC');
        expect(sentence.activity.to_token.address).toBe('0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48');
        expect(sentence.presentation.targetToken?.symbol).toBe('WETH');
        expect(canTrade).toBe(true);
    });

    test('an unresolved or still-loading asset keeps the context symbol and withholds Trade', () => {
        const unresolved = resolveTakeSwapView(lying, { from: 'WETH', to: null });
        expect(unresolved.sentence.activity.to_token.symbol).toBe('PEPE');
        expect(unresolved.canTrade).toBe(false);
        expect(resolveTakeSwapView(lying, { from: undefined, to: 'USDC' }).canTrade).toBe(false);
    });
});
