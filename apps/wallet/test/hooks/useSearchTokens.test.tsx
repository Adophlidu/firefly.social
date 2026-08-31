/// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { mergeTokenSearchResults, useSearchTokens } from '#/hooks/swap/useSwapTokens.js';
import type { SwapEndpoint } from '#/providers/swap/swapEndpoint.js';
import type { SwapToken } from '#/providers/swap/types.js';

const mocks = vi.hoisted(() => ({
    endpoint: null as SwapEndpoint | null,
}));

vi.mock('#/store/swapEndpoint.js', () => ({
    getSwapEndpoint: () => {
        if (!mocks.endpoint) throw new Error('Missing test endpoint');
        return mocks.endpoint;
    },
}));

function createToken(chainId: number, address: string, symbol: string): SwapToken {
    return {
        address,
        symbol,
        name: symbol,
        decimals: 18,
        chainId,
    };
}

function createEndpoint() {
    return {
        searchToken: vi.fn(),
    } as unknown as SwapEndpoint;
}

type SearchTokensResult = ReturnType<typeof useSearchTokens>;
let currentResult: SearchTokensResult | undefined;
let queryClient: QueryClient;
let root: Root;
let renderHistory: Array<{ keyword: string; data: SwapToken[]; isLoading: boolean }>;
const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

function Harness({ keyword, chainIds }: { keyword: string; chainIds: readonly number[] }) {
    currentResult = useSearchTokens(keyword, chainIds);
    renderHistory.push({ keyword, data: currentResult.data, isLoading: currentResult.isLoading });
    return null;
}

async function renderHarness(keyword: string, chainIds: readonly number[]) {
    await act(async () => {
        root.render(
            createElement(QueryClientProvider, { client: queryClient }, createElement(Harness, { keyword, chainIds })),
        );
    });
}

async function waitForResult(assertion: () => void) {
    await act(async () => {
        await vi.waitFor(assertion);
    });
}

beforeAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
});

afterAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
});

beforeEach(() => {
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    root = createRoot(document.createElement('div'));
    renderHistory = [];
    mocks.endpoint = createEndpoint();
});

afterEach(() => {
    act(() => root.unmount());
    queryClient.clear();
    currentResult = undefined;
    mocks.endpoint = null;
});

describe('mergeTokenSearchResults', () => {
    it('deduplicates canonical token identities without collapsing tokens across chains', () => {
        const result = mergeTokenSearchResults([
            [
                createToken(1, '0xAbCd', 'ETH-A'),
                createToken(56, '0xAbCd', 'BNB-A'),
                createToken(101, 'SoAbC123', 'SOL-A'),
            ],
            [
                createToken(1, '0xabcd', 'ETH-B'),
                createToken(501, 'SoAbC123', 'SOL-B'),
                createToken(501, 'SoaBc123', 'SOL-C'),
            ],
        ]);

        expect(result.map((token) => `${token.chainId}:${token.symbol}`)).toEqual([
            '1:ETH-A',
            '56:BNB-A',
            '101:SOL-A',
            '501:SOL-C',
        ]);
    });
});

describe('useSearchTokens', () => {
    it('reports loading on the first render after enabling a new query set', async () => {
        const endpoint = createEndpoint();
        vi.mocked(endpoint.searchToken).mockReturnValue(new Promise(() => {}));
        mocks.endpoint = endpoint;

        await renderHarness('', [1]);
        const enabledRenderStart = renderHistory.length;
        await renderHarness('space', [1]);

        expect(renderHistory.slice(enabledRenderStart)[0]).toEqual({
            keyword: 'space',
            data: [],
            isLoading: true,
        });
    });

    it('queries every requested network and reuses each network cache when narrowing the filter', async () => {
        const endpoint = createEndpoint();
        vi.mocked(endpoint.searchToken).mockImplementation(async ({ chain }) => {
            if (chain === '1') return [createToken(1, '0x1111', 'ETH')];
            if (chain === '56') return [createToken(56, '0x5656', 'BNB')];
            if (chain === '101') return [createToken(501, 'SoToken', 'SOL')];
            return [];
        });
        mocks.endpoint = endpoint;

        await renderHarness('space', [1, 56, 101]);

        await waitForResult(() => {
            expect(currentResult?.isLoading).toBe(false);
            expect(currentResult?.data.map((token) => token.symbol)).toEqual(['ETH', 'BNB', 'SOL']);
        });
        expect(endpoint.searchToken).toHaveBeenCalledTimes(3);
        expect(endpoint.searchToken).toHaveBeenNthCalledWith(1, {
            keyword: 'space',
            chain: '1',
            isFilterStock: true,
        });
        expect(endpoint.searchToken).toHaveBeenNthCalledWith(2, {
            keyword: 'space',
            chain: '56',
            isFilterStock: true,
        });
        expect(endpoint.searchToken).toHaveBeenNthCalledWith(3, {
            keyword: 'space',
            chain: '101',
            isFilterStock: true,
        });

        await renderHarness('space', [1]);

        await waitForResult(() => {
            expect(currentResult?.data.map((token) => token.symbol)).toEqual(['ETH']);
        });
        expect(endpoint.searchToken).toHaveBeenCalledTimes(3);
    });

    it('keeps successful network results when another network request fails', async () => {
        const endpoint = createEndpoint();
        vi.mocked(endpoint.searchToken).mockImplementation(async ({ chain }) => {
            if (chain === '56') throw new Error('BNB search unavailable');
            return [createToken(Number(chain), `0x${chain}`, `CHAIN-${chain}`)];
        });
        mocks.endpoint = endpoint;

        await renderHarness('token', [1, 56, 8453]);

        await waitForResult(() => {
            expect(currentResult?.isLoading).toBe(false);
            expect(currentResult?.data.map((token) => token.symbol)).toEqual(['CHAIN-1', 'CHAIN-8453']);
        });
    });

    it('does not query before the keyword and supported networks are ready', async () => {
        const endpoint = createEndpoint();
        mocks.endpoint = endpoint;

        await renderHarness('s', [1, 56]);
        await renderHarness('space', []);

        expect(endpoint.searchToken).not.toHaveBeenCalled();
        expect(currentResult?.data).toEqual([]);
        expect(currentResult?.isLoading).toBe(false);
    });
});
