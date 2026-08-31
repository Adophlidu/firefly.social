/// @vitest-environment jsdom

import { i18n } from '@lingui/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { useSwapQuoteCore } from '#/hooks/swap/useSwapQuoteCore.js';
import type { SwapEndpoint } from '#/providers/swap/swapEndpoint.js';
import type { CrossChainQuote, StockQuote, SwapToken } from '#/providers/swap/types.js';

const mocks = vi.hoisted(() => ({
    endpoint: null as SwapEndpoint | null,
}));

vi.mock('@dimensiondev/hooks/useDebouncedValue', () => ({ useDebouncedValue: (value: unknown) => value }));
vi.mock('#/store/swapEndpoint.js', () => ({
    getSwapEndpoint: () => {
        if (!mocks.endpoint) throw new Error('Missing test endpoint');
        return mocks.endpoint;
    },
}));

const walletAddress = '0x1111111111111111111111111111111111111111';
const recipientAddress = '0x2222222222222222222222222222222222222222';
const fromToken: SwapToken = {
    address: '0x3333333333333333333333333333333333333333',
    symbol: 'USDC',
    name: 'USD Coin',
    decimals: 6,
    chainId: 1,
};
const toToken: SwapToken = {
    address: '0x4444444444444444444444444444444444444444',
    symbol: 'USDT',
    name: 'Tether',
    decimals: 6,
    chainId: 1,
};

function createEndpoint() {
    return {
        getStockQuote: vi.fn(),
        getSwapQuote: vi.fn(),
        getCrossChainQuote: vi.fn(),
    } as unknown as SwapEndpoint;
}

type QuoteResult = ReturnType<typeof useSwapQuoteCore>;
let currentResult: QuoteResult | undefined;
let root: Root;
let queryClient: QueryClient;
const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

function Harness({
    sourceToken = fromToken,
    targetToken = toToken,
    areTokenKindsResolved,
}: {
    sourceToken?: SwapToken;
    targetToken?: SwapToken;
    areTokenKindsResolved: boolean;
}) {
    currentResult = useSwapQuoteCore({
        fromToken: sourceToken,
        toToken: targetToken,
        fromAmount: '1',
        fromChainId: sourceToken.chainId,
        walletAddress,
        slippage: 0.5,
        toChainId: targetToken.chainId,
        recipientAddress,
        areTokenKindsResolved,
    });
    return null;
}

async function renderHarness(props: Parameters<typeof Harness>[0]) {
    await act(async () => {
        root.render(createElement(QueryClientProvider, { client: queryClient }, createElement(Harness, props)));
    });
}

beforeAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
    i18n.loadAndActivate({ locale: 'en', messages: {} });
});

afterAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
});

beforeEach(() => {
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    root = createRoot(document.createElement('div'));
    mocks.endpoint = createEndpoint();
});

afterEach(() => {
    act(() => root.unmount());
    queryClient.clear();
    currentResult = undefined;
    mocks.endpoint = null;
});

describe('useSwapQuoteCore fail-closed routing', () => {
    it('masks a cached generic quote and keeps refetch disabled while token kinds are unknown', async () => {
        const cachedQuote: CrossChainQuote = {
            fromToken,
            toToken,
            fromAmount: '1',
            toAmount: '1',
            rate: 1,
        };
        queryClient.setQueryData(
            [
                'bridge-quote',
                fromToken.address,
                toToken.address,
                '1',
                fromToken.chainId,
                toToken.chainId,
                0.5,
                walletAddress,
                recipientAddress,
            ],
            cachedQuote,
        );

        await renderHarness({ areTokenKindsResolved: false });

        expect(currentResult?.quote).toBeNull();
        expect(mocks.endpoint?.getStockQuote).not.toHaveBeenCalled();
        expect(mocks.endpoint?.getSwapQuote).not.toHaveBeenCalled();
        expect(mocks.endpoint?.getCrossChainQuote).not.toHaveBeenCalled();

        act(() => currentResult?.refetch());
        expect(mocks.endpoint?.getCrossChainQuote).not.toHaveBeenCalled();
    });

    it('requests and exposes a stock quote on Solana', async () => {
        const solanaStock: SwapToken = {
            ...fromToken,
            address: 'SoStockAbC123',
            chainId: 501,
            isStockToken: true,
        };
        const solanaCrypto: SwapToken = {
            ...toToken,
            address: 'SoCryptoAbC123',
            chainId: 501,
        };
        const stockQuote: StockQuote = {
            fromToken: solanaStock,
            toToken: solanaCrypto,
            fromAmount: '1',
            toAmount: '2',
            rate: 2,
            rawFromAmount: '1000000',
            rawToAmount: '2000000',
            rawMinReceived: '1900000',
            receiverAddress: recipientAddress,
        };
        vi.mocked(mocks.endpoint!.getStockQuote).mockResolvedValue(stockQuote);

        await renderHarness({
            sourceToken: solanaStock,
            targetToken: solanaCrypto,
            areTokenKindsResolved: true,
        });

        await act(async () => {
            await vi.waitFor(() => expect(currentResult?.quote).toEqual(stockQuote));
        });
        expect(mocks.endpoint?.getStockQuote).toHaveBeenCalledOnce();
        expect(mocks.endpoint?.getStockQuote).toHaveBeenCalledWith(expect.objectContaining({ chainId: 501 }));
        expect(currentResult?.error).toBeNull();
    });
});
