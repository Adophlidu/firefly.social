// @vitest-environment jsdom

import { NetworkType, Source } from '@dimensiondev/enums';
import { createIndicator, createNextIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, waitFor } from '@testing-library/react';
import { createElement, Suspense } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ProfileTransactions } from '#/components/Transactions/ProfileTransactions.js';

const { getProfileTransactions } = vi.hoisted(() => ({
    getProfileTransactions: vi.fn(),
}));

vi.mock('#/components/Transactions/getTransactions.js', () => ({ getProfileTransactions }));
vi.mock('#/components/Transactions/getTransactionsItemContent.js', () => ({
    getTransactionsItemContent: () => null,
}));
vi.mock('#/components/Profile/useWalletMixAddresses.js', () => ({
    useWalletMixAddresses: (address: string) => [address],
}));
vi.mock('#/store/useTradesTypeFilterStore.js', () => ({
    TradesFilterNamespace: { Profile: 'profile' },
    useTradesTypeFilterStore: () => ({ selectedTypes: [] }),
}));
vi.mock('#/store/useTransactionsStore.js', () => ({
    useTransactionsStateStore: () => ({ selectedChainId: null }),
}));
vi.mock('@dimensiondev/web3/utils/getAddressType', () => ({
    getAddressType: () => NetworkType.Ethereum,
}));
vi.mock('#/components/ListInPage.js', () => ({
    ListInPage: ({ queryResult }: { queryResult: { data: unknown[] } }) =>
        createElement('div', { 'data-testid': 'list' }, `items:${queryResult.data.length}`),
}));

const ADDRESS_A = '0x1111111111111111111111111111111111111111';
const ADDRESS_B = '0x2222222222222222222222222222222222222222';

const clients: QueryClient[] = [];

function mount(address: string) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
    clients.push(client);
    const tree = (addr: string) =>
        createElement(
            QueryClientProvider,
            { client },
            createElement(
                Suspense,
                { fallback: createElement('div', null, 'loading') },
                createElement(ProfileTransactions, { address: addr, sources: [Source.Perps] }),
            ),
        );
    const view = render(tree(address));
    return { ...view, setAddress: (addr: string) => view.rerender(tree(addr)) };
}

beforeEach(() => {
    vi.clearAllMocks();
});

afterEach(() => {
    cleanup();
    clients.splice(0).forEach((client) => client.clear());
});

describe('ProfileTransactions', () => {
    it('caps empty-page auto-fetches instead of draining every empty Hyperliquid window', async () => {
        let page = 0;
        getProfileTransactions.mockImplementation(async () => {
            page += 1;
            const indicator = createIndicator(undefined, page === 1 ? '' : `hyperliquid:${page}`);
            return createPageable([], indicator, createNextIndicator(indicator, `hyperliquid:${page + 1}`));
        });

        mount(ADDRESS_A);

        // 1 initial fetch + at most 2 empty auto-advances = 3 total calls.
        await waitFor(() => expect(getProfileTransactions).toHaveBeenCalledTimes(3));
        await new Promise((resolve) => setTimeout(resolve, 30));
        expect(getProfileTransactions).toHaveBeenCalledTimes(3);
    });

    it('resets the empty-page auto-fetch budget when navigating to another address', async () => {
        let page = 0;
        getProfileTransactions.mockImplementation(async () => {
            page += 1;
            const indicator = createIndicator(undefined, page === 1 ? '' : `hyperliquid:${page}`);
            return createPageable([], indicator, createNextIndicator(indicator, `hyperliquid:${page + 1}`));
        });

        const view = mount(ADDRESS_A);
        await waitFor(() => expect(getProfileTransactions).toHaveBeenCalledTimes(3));

        view.setAddress(ADDRESS_B);
        await waitFor(() => expect(getProfileTransactions).toHaveBeenCalledTimes(6));
    });
});
