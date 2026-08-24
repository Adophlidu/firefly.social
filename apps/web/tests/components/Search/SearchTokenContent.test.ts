/// @vitest-environment jsdom

import { TokenPlatformType } from '@dimensiondev/enums';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createElement, Suspense, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { SearchTokenContent } from '#/app/[locale]/(normal)/search/[...slug]/pages/SearchTokenContent.js';
import { findRWATokensByStockCandidates, searchRWATokens } from '#/providers/firefly/endpoint/searchRWATokens.js';
import { searchTokensBulk } from '#/providers/firefly/worker/searchTokensBulk.js';

const { hiddenTokenState, searchState } = vi.hoisted(() => ({
    hiddenTokenState: { keys: new Set<string>() },
    searchState: { keyword: 'AAPL' },
}));

vi.mock('@dimensiondev/ui/Empty', () => ({ Empty: () => createElement('span', null, 'empty') }));
vi.mock('@dimensiondev/ui/NoResultsFallback', () => ({
    NoResultsFallback: ({ message }: { message: ReactNode }) => createElement('div', null, message),
}));
vi.mock('@lingui/react/macro', () => ({ Trans: ({ children }: { children: ReactNode }) => children }));
vi.mock('#/esm/navigation.js', () => ({ redirect: vi.fn() }));
vi.mock('#/components/Search/SearchTokenResults.js', () => ({
    SearchTokenResults: ({ groups }: { groups: { rwa: unknown[]; coins: unknown[]; dex: unknown[] } }) =>
        createElement(
            'div',
            {
                'data-testid': 'search-token-results',
                'data-rwa-count': groups.rwa.length,
                'data-coins-count': groups.coins.length,
                'data-dex-count': groups.dex.length,
            },
            `stock-results:${groups.rwa.length}`,
        ),
}));
vi.mock('#/hooks/useHiddenTokens.js', () => ({
    useHiddenTokens: () => ({ hiddenKeys: hiddenTokenState.keys }),
}));
vi.mock('#/providers/firefly/endpoint/searchRWATokens.js', () => ({
    findRWATokensByStockCandidates: vi.fn(),
    searchRWATokens: vi.fn(),
}));
vi.mock('#/providers/firefly/worker/searchTokensBulk.js', () => ({ searchTokensBulk: vi.fn() }));
vi.mock('#/store/useSearchStore.js', () => ({
    useSearchStateStore: () => ({ searchKeyword: searchState.keyword }),
}));

beforeEach(() => {
    hiddenTokenState.keys = new Set();
    searchState.keyword = 'AAPL';
    vi.mocked(searchTokensBulk).mockReset();
    vi.mocked(searchRWATokens).mockReset();
    vi.mocked(findRWATokensByStockCandidates).mockReset().mockResolvedValue([]);
});

afterEach(() => {
    cleanup();
});

describe('SearchTokenContent', () => {
    test('does not reuse the suggestion-list array cache for grouped token results', async () => {
        const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        queryClient.setQueryData(['search-tokens', 'AAPL'], [{ symbol: 'AAPL' }]);
        vi.mocked(searchTokensBulk).mockResolvedValue([]);
        vi.mocked(searchRWATokens).mockResolvedValue([
            {
                id: 1,
                chain_index: '56',
                chain_id: 56,
                token_contract_address: '0x1111111111111111111111111111111111111111',
                token_symbol: 'AAPL',
                token_name: 'Apple Tokenized Stock',
                stock_code: 'AAPL',
                decimal: '18',
            },
        ]);

        render(
            createElement(
                QueryClientProvider,
                { client: queryClient },
                createElement(Suspense, { fallback: 'loading' }, createElement(SearchTokenContent)),
            ),
        );

        await waitFor(() => expect(screen.getByText('stock-results:1')).toBeTruthy());
        expect(searchTokensBulk).toHaveBeenCalledWith('AAPL', true);
        expect(searchRWATokens).toHaveBeenCalledWith('AAPL');
    });

    test('resolves a full company name through an exact stock candidate', async () => {
        searchState.keyword = 'Apple';
        const stockCandidate = {
            api_symbol: 'AAPL',
            id: 'apple',
            largeLogo: '',
            name: 'Apple Inc.',
            symbol: 'AAPL',
            thumbnail: '',
            is_stock: true,
            chainId: 56,
            address: '0x1111111111111111111111111111111111111111',
        };
        const exactRWATokens = Array.from({ length: 9 }, (_, index) => ({
            id: index + 1,
            chain_id: index === 0 ? 56 : 1,
            token_contract_address: `0x${String(index + 2).padStart(40, '0')}`,
            token_symbol: index === 0 ? 'AAPLB' : `AAPL${index}`,
            token_name: index === 0 ? 'AAPLB' : `AAPL${index}`,
            stock_code: 'AAPL',
        }));
        vi.mocked(searchTokensBulk).mockResolvedValue([stockCandidate]);
        vi.mocked(searchRWATokens).mockResolvedValue([]);
        vi.mocked(findRWATokensByStockCandidates).mockResolvedValue(exactRWATokens);

        const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        render(
            createElement(
                QueryClientProvider,
                { client: queryClient },
                createElement(Suspense, { fallback: 'loading' }, createElement(SearchTokenContent)),
            ),
        );

        await waitFor(() => expect(screen.getByText('stock-results:9')).toBeTruthy());
        expect(searchTokensBulk).toHaveBeenCalledWith('Apple', true);
        expect(searchRWATokens).toHaveBeenCalledWith('Apple');
        expect(findRWATokensByStockCandidates).toHaveBeenCalledWith([stockCandidate]);
        expect(screen.queryByRole('alert')).toBeNull();
    });

    test('counts a failed exact stock lookup as an RWA source failure', async () => {
        vi.mocked(searchTokensBulk).mockResolvedValue([
            {
                api_symbol: 'AAPL',
                id: 'apple',
                largeLogo: '',
                name: 'Apple Inc.',
                symbol: 'AAPL',
                thumbnail: '',
                is_stock: true,
                chainId: 56,
                address: '0x1111111111111111111111111111111111111111',
            },
        ]);
        vi.mocked(searchRWATokens).mockResolvedValue([]);
        vi.mocked(findRWATokensByStockCandidates).mockRejectedValue(new Error('exact RWA lookup unavailable'));

        const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        render(
            createElement(
                QueryClientProvider,
                { client: queryClient },
                createElement(Suspense, { fallback: 'loading' }, createElement(SearchTokenContent)),
            ),
        );

        await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
        expect(screen.getByRole('alert').textContent).toContain('Some search results could not be loaded.');
        expect(screen.queryByText('empty')).toBeNull();
    });

    test('keeps partial results visible and offers to retry a failed source', async () => {
        const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        vi.mocked(searchTokensBulk).mockRejectedValue(new Error('coin search unavailable'));
        vi.mocked(searchRWATokens).mockResolvedValue([
            {
                id: 1,
                chain_id: 56,
                token_contract_address: '0x1111111111111111111111111111111111111111',
                token_symbol: 'AAPL',
                token_name: 'Apple Tokenized Stock',
            },
        ]);

        render(
            createElement(
                QueryClientProvider,
                { client: queryClient },
                createElement(Suspense, { fallback: 'loading' }, createElement(SearchTokenContent)),
            ),
        );

        await waitFor(() => expect(screen.getByText('stock-results:1')).toBeTruthy());
        expect(screen.getByRole('alert').textContent).toContain('Some search results could not be loaded.');
        expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();
        expect(screen.queryByText('empty')).toBeNull();
    });

    test('filters hidden contracts from tokenized-stock, coin, and dex groups', async () => {
        const hiddenStockAddress = '0x1111111111111111111111111111111111111111';
        const visibleStockAddress = '0x2222222222222222222222222222222222222222';
        const hiddenCoinAddress = '0x3333333333333333333333333333333333333333';
        const hiddenDexAddress = '0x5555555555555555555555555555555555555555';
        const visibleDexAddress = '0x6666666666666666666666666666666666666666';
        hiddenTokenState.keys = new Set([
            `1:${hiddenStockAddress}`,
            `1:${hiddenCoinAddress}`,
            `56:${hiddenDexAddress}`,
        ]);
        vi.mocked(searchTokensBulk).mockResolvedValue([
            {
                api_symbol: 'HIDDEN',
                id: 'hidden-coin',
                largeLogo: '',
                name: 'Hidden Coin',
                symbol: 'HIDDEN',
                thumbnail: '',
                chainId: 1,
                address: hiddenCoinAddress,
                platform_type: TokenPlatformType.Cex,
            },
            {
                api_symbol: 'VISIBLE',
                id: 'visible-coin',
                largeLogo: '',
                name: 'Visible Coin',
                symbol: 'VISIBLE',
                thumbnail: '',
                platform_type: TokenPlatformType.Cex,
            },
            {
                api_symbol: 'HIDDENDEX',
                id: 'hidden-dex',
                largeLogo: '',
                name: 'Hidden Dex Token',
                symbol: 'HIDDENDEX',
                thumbnail: '',
                chainId: 56,
                address: hiddenDexAddress,
                platform_type: TokenPlatformType.Dex,
            },
            {
                api_symbol: 'VISIBLEDEX',
                id: 'visible-dex',
                largeLogo: '',
                name: 'Visible Dex Token',
                symbol: 'VISIBLEDEX',
                thumbnail: '',
                chainId: 56,
                address: visibleDexAddress,
                platform_type: TokenPlatformType.Dex,
            },
        ]);
        vi.mocked(searchRWATokens).mockResolvedValue([
            {
                id: 1,
                chain_id: 1,
                token_contract_address: hiddenStockAddress,
                token_symbol: 'HIDDENSTOCK',
                token_name: 'Hidden Stock',
            },
            {
                id: 2,
                chain_id: 56,
                token_contract_address: visibleStockAddress,
                token_symbol: 'VISIBLESTOCK',
                token_name: 'Visible Stock',
            },
        ]);

        const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        render(
            createElement(
                QueryClientProvider,
                { client: queryClient },
                createElement(Suspense, { fallback: 'loading' }, createElement(SearchTokenContent)),
            ),
        );

        const results = await screen.findByTestId('search-token-results');
        expect(results.getAttribute('data-rwa-count')).toBe('1');
        expect(results.getAttribute('data-coins-count')).toBe('1');
        expect(results.getAttribute('data-dex-count')).toBe('1');
        const cached = queryClient.getQueryData<{
            groups: { rwa: unknown[]; coins: unknown[]; dex: unknown[] };
        }>(['search-token-groups', 'AAPL']);
        expect(cached?.groups.rwa).toHaveLength(2);
        expect(cached?.groups.coins).toHaveLength(2);
        expect(cached?.groups.dex).toHaveLength(2);
    });

    test('shows no results when every successful result is hidden', async () => {
        const hiddenAddress = '0x7777777777777777777777777777777777777777';
        hiddenTokenState.keys = new Set([`1:${hiddenAddress}`]);
        vi.mocked(searchTokensBulk).mockResolvedValue([
            {
                api_symbol: 'HIDDEN',
                id: 'hidden-token',
                largeLogo: '',
                name: 'Hidden Token',
                symbol: 'HIDDEN',
                thumbnail: '',
                chainId: 1,
                address: hiddenAddress,
                platform_type: TokenPlatformType.Dex,
            },
        ]);
        vi.mocked(searchRWATokens).mockResolvedValue([]);

        const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        render(
            createElement(
                QueryClientProvider,
                { client: queryClient },
                createElement(Suspense, { fallback: 'loading' }, createElement(SearchTokenContent)),
            ),
        );

        await waitFor(() => expect(screen.getByText('empty')).toBeTruthy());
        expect(screen.queryByTestId('search-token-results')).toBeNull();
    });

    test('keeps the retry alert when all visible results are hidden and another source fails', async () => {
        const hiddenAddress = '0x8888888888888888888888888888888888888888';
        hiddenTokenState.keys = new Set([`1:${hiddenAddress}`]);
        vi.mocked(searchTokensBulk).mockResolvedValue([
            {
                api_symbol: 'HIDDEN',
                id: 'hidden-token',
                largeLogo: '',
                name: 'Hidden Token',
                symbol: 'HIDDEN',
                thumbnail: '',
                chainId: 1,
                address: hiddenAddress,
                platform_type: TokenPlatformType.Dex,
            },
        ]);
        vi.mocked(searchRWATokens).mockRejectedValue(new Error('stock search unavailable'));

        const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        render(
            createElement(
                QueryClientProvider,
                { client: queryClient },
                createElement(Suspense, { fallback: 'loading' }, createElement(SearchTokenContent)),
            ),
        );

        await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
        expect(screen.getByRole('alert').textContent).toContain('Some search results could not be loaded.');
        expect(screen.queryByText('empty')).toBeNull();
    });

    test('shows a retryable error instead of no results when both sources fail', async () => {
        const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        vi.mocked(searchTokensBulk).mockRejectedValue(new Error('coin search unavailable'));
        vi.mocked(searchRWATokens)
            .mockRejectedValueOnce(new Error('stock search unavailable'))
            .mockResolvedValueOnce([]);

        render(
            createElement(
                QueryClientProvider,
                { client: queryClient },
                createElement(Suspense, { fallback: 'loading' }, createElement(SearchTokenContent)),
            ),
        );

        await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
        expect(screen.getByRole('alert').textContent).toContain('Search results could not be loaded.');
        expect(screen.queryByText('empty')).toBeNull();

        fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
        await waitFor(() =>
            expect(screen.getByRole('alert').textContent).toContain('Some search results could not be loaded.'),
        );
        expect(searchRWATokens).toHaveBeenCalledTimes(2);
    });
});
