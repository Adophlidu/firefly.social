// @vitest-environment jsdom

import { MetadataAttributeType } from '@dimensiondev/enums';
import { cleanup, render, screen } from '@testing-library/react';
import { NullComponent } from '@tests/fixtures/components.js';
import { LTP1_SPEC_EXAMPLES } from '@tests/fixtures/ltp1SpecExamples.js';
import { createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    event: undefined as unknown,
    perpsMarket: undefined as unknown,
    openPerpsOrder: vi.fn(() => Promise.resolve()),
    symbols: {} as Record<string, string | null | undefined>,
}));

vi.mock('@dimensiondev/assets/brands/hyperliquid.svg', () => ({ default: NullComponent }));
vi.mock('@dimensiondev/ui/Avatar', () => ({ Avatar: NullComponent }));
vi.mock('@dimensiondev/ui/ChainIcon', () => ({ ChainIcon: NullComponent }));
vi.mock('@dimensiondev/ui/PerpsCoinIcon', () => ({ PerpsCoinIcon: NullComponent }));
vi.mock('@dimensiondev/ui/PredictionPlatformIcon', () => ({ PredictionPlatformIcon: NullComponent }));
vi.mock('@dimensiondev/ui/TokenIcon', () => ({ TokenIcon: NullComponent }));
vi.mock('@tanstack/react-query', () => ({
    useQuery: ({ queryKey }: { queryKey: string[] }) => ({
        data: queryKey[0] === 'token-perps-market' ? mocks.perpsMarket : undefined,
    }),
}));
vi.mock('#/components/BetItem.js', () => ({
    BetItem: ({ event, hideBookmark }: { event: { title: string }; hideBookmark?: boolean }) =>
        createElement('div', { 'data-hide-bookmark': String(!!hideBookmark) }, `BetItem ${event.title}`),
}));
vi.mock('#/components/EmbedCards/TokenCard.js', () => ({
    TokenCard: ({ address, coingeckoId }: { address: string; coingeckoId?: string }) =>
        createElement('div', null, coingeckoId ? `TokenCard coin:${coingeckoId}` : `TokenCard ${address}`),
}));
vi.mock('#/components/Image.js', () => ({ Image: NullComponent }));
vi.mock('#/components/Link.js', () => ({
    Link: ({ children, onClick: _onClick, ...props }: { children?: ReactNode; href: string; onClick?: unknown }) =>
        createElement('a', props, children),
}));
vi.mock('#/components/Perps/hooks/useOpenPerpsOrder.js', () => ({ useOpenPerpsOrder: () => mocks.openPerpsOrder }));
vi.mock('#/components/Prediction/PredictionEventImage.js', () => ({ PredictionEventImage: NullComponent }));
vi.mock('#/components/TimeStampFormatter.js', () => ({ TimestampFormatter: () => '1h' }));
vi.mock('#/components/TokenProfile/SwapButton.js', () => ({
    SwapButton: ({ children, swapProps }: { children?: ReactNode; swapProps: Record<string, unknown> }) =>
        createElement('button', { 'data-swap': JSON.stringify(swapProps) }, children),
}));
vi.mock('#/esm/dynamic.js', () => ({ dynamic: () => NullComponent }));
vi.mock('#/helpers/getProfileUrl.js', () => ({ getProfileUrl: () => '/profile' }));
vi.mock('#/helpers/openPredictionPage.js', () => ({ openPredictionPage: vi.fn() }));
vi.mock('#/hooks/prediction/useBetsEventBySlug.js', () => ({ useBetsEventBySlug: () => mocks.event }));
vi.mock('#/services/postHyperliquidInfo.js', () => ({ postHyperliquidInfo: vi.fn() }));
vi.mock('#/hooks/useWalletSocialIdentity.js', () => ({ useWalletSocialIdentity: () => ({ data: null }) }));
vi.mock('#/components/Takes/hooks/useTakeSwapAssetSymbol.js', () => ({
    useTakeSwapAssetSymbol: (assetId: string) => mocks.symbols[assetId],
}));

import { TakeQuotedCard } from '#/components/Takes/TakeQuotedCard.js';
import { type Ltp1Context, readLtp1Context } from '#/helpers/ltp1/contexts.js';
import { resolveLtp1EvmNativeAsset } from '#/helpers/ltp1/interop.js';
import { ltp1TokenEnvelope } from '#/helpers/ltp1/producers/token.js';
import { LTP1_CONTEXT_ATTRIBUTE_KEY } from '#/helpers/ltp1/protocol.js';

function parse(envelope: unknown): Ltp1Context {
    const context = readLtp1Context([
        { key: LTP1_CONTEXT_ATTRIBUTE_KEY, type: MetadataAttributeType.JSON, value: JSON.stringify(envelope) },
    ]);
    if (!context) throw new Error('fixture did not parse');
    return context;
}

const WALLET = '0x368a9c423d0ce3d9887950125b1db4bb306c1b7d';

const polymarketTrade = (() => {
    const envelope = structuredClone(LTP1_SPEC_EXAMPLES.s8_9_2.envelope);
    Object.assign(envelope.contexts[0].data.trade, {
        condition_id: '0xcond',
        outcome: 'Yes',
        outcome_index: 0,
        price: 0.5,
        proxy_wallet: WALLET,
        side: 'BUY',
        size: 1000.4,
        timestamp: 1793856076,
    });
    return parse(envelope);
})();

const tokenAsset = parse(
    ltp1TokenEnvelope({
        assetId: 'eip155:1/erc20:0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
        network: 'eip155:1',
        kind: 'fungible-token',
        standard: 'erc20',
        name: 'USD Coin',
        symbol: 'USDC',
        decimals: 6,
    }),
);

const event = {
    title: 'Presidential Election Winner 2028',
    slug: 'presidential-election-winner-2028',
    platform: 'polymarket',
    markets: [
        {
            conditionId: '0xcond',
            slug: 'market-slug',
            isResolved: false,
            title: 'Live market title',
            outcomes: [{ label: 'Up' }, { label: 'Down' }],
        },
    ],
};

beforeEach(() => {
    mocks.event = undefined;
    mocks.perpsMarket = undefined;
    mocks.symbols = {
        'eip155:1/erc20:0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2': 'WETH',
        'eip155:1/erc20:0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48': 'USDC',
    };
});
afterEach(cleanup);

describe('polymarket-market', () => {
    const context = parse(LTP1_SPEC_EXAMPLES.s8_9_1.envelope);

    test('renders nothing until the live event loads, then the market card', () => {
        const { container } = render(createElement(TakeQuotedCard, { context }));
        expect(container.textContent).toBe('');
        cleanup();
        mocks.event = event;
        render(createElement(TakeQuotedCard, { context }));
        const betItem = screen.getByText('BetItem Presidential Election Winner 2028');
        expect(betItem).toBeTruthy();
        expect(betItem.getAttribute('data-hide-bookmark')).toBe('true');
    });

    test('showTargetCard=false hides it', () => {
        mocks.event = event;
        const { container } = render(createElement(TakeQuotedCard, { context, showTargetCard: false }));
        expect(container.textContent).toBe('');
    });
});

describe('polymarket-trade', () => {
    test('trader row, sentence and market title chip; Trade while open', () => {
        mocks.event = event;
        render(createElement(TakeQuotedCard, { context: polymarketTrade, showTargetCard: false }));
        const card = screen.getByTestId('take-card-polymarket-trade');
        expect(card.textContent).toContain('0x368A...1b7d');
        expect(card.textContent).toContain('Bought');
        expect(card.textContent).toContain('$500.2');
        expect(card.textContent).toContain('50¢');
        // The chip and outcome follow the live market Trade opens, not the context's text.
        expect(card.textContent).toContain('Live market title');
        expect(card.textContent).toContain('Up');
        expect(card.textContent).not.toContain('Presidential Election Winner 2028');
        const action = screen.getByTestId('take-card-action');
        expect(action.textContent).toContain('Trade');
        expect(action.getAttribute('href')).toBeNull();
    });

    test('before the event loads, the context text and only an event link', () => {
        render(createElement(TakeQuotedCard, { context: polymarketTrade, showTargetCard: false }));
        const card = screen.getByTestId('take-card-polymarket-trade');
        expect(card.textContent).toContain('Presidential Election Winner 2028');
        expect(screen.getByTestId('take-card-action').getAttribute('href')).toBe(
            '/polymarket/event/presidential-election-winner-2028',
        );
    });

    test('a condition id the event does not list keeps Trade to an event link', () => {
        mocks.event = { ...event, markets: [{ ...event.markets[0], conditionId: '0xother' }] };
        render(createElement(TakeQuotedCard, { context: polymarketTrade, showTargetCard: false }));
        const action = screen.getByTestId('take-card-action');
        expect(action.textContent).toContain('Trade');
        expect(action.getAttribute('href')).toBe('/polymarket/event/presidential-election-winner-2028');
    });

    test('View Details once the market resolved', () => {
        mocks.event = { ...event, markets: [{ ...event.markets[0], isResolved: true }] };
        render(createElement(TakeQuotedCard, { context: polymarketTrade }));
        const action = screen.getByTestId('take-card-action');
        expect(action.textContent).toContain('View Details');
        expect(action.getAttribute('href')).toBe('/polymarket/event/presidential-election-winner-2028');
    });
});

describe('hyperliquid-perp-market', () => {
    const context = parse(LTP1_SPEC_EXAMPLES.s8_9_5.envelope);

    test('waits for market data, then shows leverage, volume, change and mark', () => {
        const { container } = render(createElement(TakeQuotedCard, { context }));
        expect(container.textContent).toBe('');
        cleanup();
        mocks.perpsMarket = {
            maxLeverage: 40,
            volume24hUsd: 3_470_000_000,
            changePercent24h: 10.83,
            markPriceUsd: 64644,
        };
        render(createElement(TakeQuotedCard, { context }));
        const card = screen.getByTestId('take-card-perps-market');
        expect(card.getAttribute('href')).toBe('/perpetuals/BTC');
        expect(card.textContent).toContain('BTC-USDC');
        expect(card.textContent).toContain('40x');
        expect(card.textContent).toContain('$3.47B');
        expect(card.textContent).toContain('10.8%');
        expect(card.textContent).toContain('$64,644');
        expect(card.textContent).toContain('Open');
    });
});

describe('hyperliquid-perp-trade', () => {
    const context = parse(LTP1_SPEC_EXAMPLES.s8_9_8.envelope);

    test('"[Opened] $14.47 BTC 10x Long at $80,394" and Trade opens the order on the long side', () => {
        render(createElement(TakeQuotedCard, { context, showTargetCard: false }));
        const card = screen.getByTestId('take-card-perps-trade');
        expect(card.textContent).toContain('Opened');
        expect(card.textContent).toContain('BTC');
        expect(card.textContent).toContain('10x Long');
        expect(card.textContent).toContain('$80,394');
        screen.getByTestId('take-card-action').click();
        expect(mocks.openPerpsOrder).toHaveBeenCalledWith('BTC', 'buy');
    });
});

describe('hyperliquid-perp-trade action', () => {
    function withData(data: Record<string, unknown>) {
        const envelope = structuredClone(LTP1_SPEC_EXAMPLES.s8_9_8.envelope);
        Object.assign(envelope.contexts[0].data, data);
        return parse(envelope);
    }

    test.each([
        ['increased', 'Open Long', 'Increased', 'buy'],
        ['Reduced', 'Close Long', 'Reduced', 'buy'],
        ['close', 'Close Short', 'Closed', 'buy'],
    ])('action %s renders %s', (action, dir, label, side) => {
        render(createElement(TakeQuotedCard, { context: withData({ action, dir }) }));
        expect(screen.getByTestId('take-card-perps-trade').textContent).toContain(label);
        screen.getByTestId('take-card-action').click();
        expect(mocks.openPerpsOrder).toHaveBeenLastCalledWith('BTC', side);
    });

    test('a reversal reads "Long → 10x Short" and trades the side it ended on', () => {
        render(createElement(TakeQuotedCard, { context: withData({ action: 'flip', dir: 'Long > Short' }) }));
        const text = screen.getByTestId('take-card-perps-trade').textContent;
        expect(text).toContain('Reversed');
        expect(text).toContain('Long→10x Short');
        screen.getByTestId('take-card-action').click();
        expect(mocks.openPerpsOrder).toHaveBeenLastCalledWith('BTC', 'sell');
    });

    test('without action, dir decides Opened / Closed', () => {
        render(createElement(TakeQuotedCard, { context: withData({ dir: 'Close Long' }) }));
        expect(screen.getByTestId('take-card-perps-trade').textContent).toContain('Closed');
    });
});

describe('token-swap', () => {
    test('swap sentence and a Trade pre-filling both tokens', () => {
        const envelope = structuredClone(LTP1_SPEC_EXAMPLES.s8_9_15.envelope);
        Object.assign(envelope.contexts[0], {
            creatorIdentities: { wallet: { senderWallet: WALLET } },
        });
        Object.assign(envelope.contexts[0].data, { usd_value: '11518.55' });
        render(createElement(TakeQuotedCard, { context: parse(envelope) }));
        const card = screen.getByTestId('take-card-token-swap');
        expect(card.textContent).toContain('Sold');
        expect(card.textContent).toContain('WETH');
        expect(card.textContent).toContain('Uniswap V3');
        const swap = JSON.parse(card.querySelector('[data-swap]')?.getAttribute('data-swap') ?? '{}');
        expect(swap).toMatchObject({
            chainId: 1,
            toChainId: 1,
            fromToken: '0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2',
            toToken: '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
        });
    });

    test('an asset whose symbol cannot be resolved by address keeps the sentence but offers no Trade', () => {
        const envelope = structuredClone(LTP1_SPEC_EXAMPLES.s8_9_15.envelope);
        Object.assign(envelope.contexts[0], { creatorIdentities: { wallet: { senderWallet: WALLET } } });
        mocks.symbols['eip155:1/erc20:0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48'] = null;
        render(createElement(TakeQuotedCard, { context: parse(envelope) }));
        const card = screen.getByTestId('take-card-token-swap');
        expect(card.textContent).toContain('WETH');
        expect(card.querySelector('[data-swap]')).toBeNull();
    });
});

describe('onchain-asset', () => {
    test('reuses the token embed card for the contract address', () => {
        render(createElement(TakeQuotedCard, { context: tokenAsset }));
        expect(screen.getByText('TokenCard 0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48')).toBeTruthy();
    });

    test('a native coin resolves by its CoinGecko id', () => {
        render(
            createElement(TakeQuotedCard, {
                context: parse(
                    ltp1TokenEnvelope({
                        assetId: 'eip155:1/slip44:60',
                        network: 'eip155:1',
                        kind: 'native',
                        standard: 'slip44',
                        name: 'Ether',
                        symbol: 'ETH',
                        decimals: 18,
                    }),
                ),
            }),
        );
        expect(screen.getByText('TokenCard coin:ethereum')).toBeTruthy();
    });

    test.each([
        [56, 'binancecoin'],
        [8453, 'ethereum'],
        [137, 'polygon-ecosystem-token'],
        [43114, 'avalanche-2'],
    ])("chain %i's native coin renders the %s card", (chainId, coingeckoId) => {
        const native = resolveLtp1EvmNativeAsset(chainId)!;
        render(createElement(TakeQuotedCard, { context: parse(ltp1TokenEnvelope(native)) }));
        expect(screen.getByText(`TokenCard coin:${coingeckoId}`)).toBeTruthy();
    });

    test('a native coin of a chain without a CoinGecko coin renders no card', () => {
        const { container } = render(
            createElement(TakeQuotedCard, { context: parse(ltp1TokenEnvelope(resolveLtp1EvmNativeAsset(4663)!)) }),
        );
        expect(container.querySelector('[data-testid="take-card-onchain-asset"]')).toBeNull();
    });

    test('hidden on its own token page', () => {
        const { container } = render(createElement(TakeQuotedCard, { context: tokenAsset, showTargetCard: false }));
        expect(container.textContent).toBe('');
    });
});
