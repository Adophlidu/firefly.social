// @vitest-environment jsdom

import { AsyncStatus, Source } from '@dimensiondev/enums';
import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { NullComponent } from '@tests/fixtures/components.js';

const { fireflyStore, getDiscoverTransactions, listInPage, state, useFeedCursorRecovery, useSuspenseInfiniteQuery } =
    vi.hoisted(() => {
        const state = {
            hydrated: true,
            selectedTypes: [] as string[],
            session: null as null | { profileId: string },
            status: 'idle' as AsyncStatus,
        };
        return {
            fireflyStore: {
                key: 'firefly',
                use: { currentProfileSession: () => state.session, status: () => state.status },
            },
            getDiscoverTransactions: vi.fn(),
            listInPage: vi.fn((_props: Record<string, unknown>) => null),
            state,
            useFeedCursorRecovery: vi.fn(),
            useSuspenseInfiniteQuery: vi.fn((_options: Record<string, unknown>) => ({ data: [], dataUpdatedAt: 7 })),
        };
    });

vi.mock('@tanstack/react-query', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@tanstack/react-query')>()),
    useSuspenseInfiniteQuery,
}));
vi.mock('#/components/FeedLoadingIndicator.js', () => ({ FeedLoadingIndicator: NullComponent }));
vi.mock('#/components/ListInPage.js', () => ({ ListInPage: listInPage }));
vi.mock('#/components/Transactions/getTransactions.js', () => ({ getDiscoverTransactions }));
vi.mock('#/components/Transactions/getTransactionsItemContent.js', () => ({
    getTransactionsItemContent: vi.fn(),
}));
vi.mock('#/hooks/useFeedCursorRecovery.js', () => ({ useFeedCursorRecovery }));
vi.mock('#/hooks/usePersistHydrated.js', () => ({ usePersistHydrated: () => state.hydrated }));
vi.mock('#/store/useProfileStore/useFireflyProfileStore.js', () => ({ useFireflyProfileStore: fireflyStore }));
vi.mock('#/store/useTradesTypeFilterStore.js', () => ({
    TradesFilterNamespace: { Discover: 'discover' },
    useTradesTypeFilterStore: () => ({ selectedTypes: state.selectedTypes }),
}));

import { DiscoverTransactions } from '#/components/Transactions/DiscoverTransactions.js';
import { FetchError } from '#/constants/error.js';

interface CapturedQueryOptions {
    queryFn: (options: { pageParam: string; signal: AbortSignal }) => Promise<unknown>;
    queryKey: unknown[];
    select: (data: { pageParams: string[]; pages: unknown[] }) => unknown[];
}

function getQueryOptions() {
    return useSuspenseInfiniteQuery.mock.lastCall![0] as unknown as CapturedQueryOptions;
}

describe('DiscoverTransactions', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        state.hydrated = true;
        state.selectedTypes = [];
        state.session = null;
        state.status = AsyncStatus.Idle;
    });

    afterEach(() => {
        cleanup();
    });

    test('waits for the persisted session before querying', () => {
        state.hydrated = false;
        render(createElement(DiscoverTransactions));

        expect(useSuspenseInfiniteQuery).not.toHaveBeenCalled();
    });

    test('loads both sources for signed-out visitors and keeps the account out of the query key', () => {
        render(createElement(DiscoverTransactions));
        expect(getQueryOptions().queryKey).toEqual([
            'transactions',
            'discover',
            'anonymous',
            Source.Swap,
            Source.Perps,
        ]);

        state.session = { profileId: 'private-account-id' };
        render(createElement(DiscoverTransactions));
        const { queryKey } = getQueryOptions();
        expect(JSON.stringify(queryKey)).not.toContain('private-account-id');
        expect(queryKey).not.toContain('anonymous');
        expect(useFeedCursorRecovery).toHaveBeenLastCalledWith(queryKey, 7);
    });

    test.each([
        [['token'], [Source.Swap]],
        [['hyperliquid'], [Source.Perps]],
        [
            ['token', 'hyperliquid'],
            [Source.Swap, Source.Perps],
        ],
    ])('requests only the sources of the type filter %j', async (selectedTypes, sources) => {
        state.selectedTypes = selectedTypes;
        getDiscoverTransactions.mockResolvedValue({ data: [] });
        render(createElement(DiscoverTransactions));

        await getQueryOptions().queryFn({ pageParam: '', signal: new AbortController().signal });

        expect(getDiscoverTransactions).toHaveBeenCalledExactlyOnceWith(sources, '', expect.any(AbortSignal));
    });

    test('restarts every source from the first batch when a cursor expired', async () => {
        render(createElement(DiscoverTransactions));
        const options = getQueryOptions();
        getDiscoverTransactions
            .mockRejectedValueOnce(
                new FetchError(
                    'failed to fetch',
                    'https://example.com/v2/feed/discover/perps',
                    400,
                    'Bad Request',
                    JSON.stringify({ code: 2800, error: ['Cursor expired; refresh without cursor'] }),
                ),
            )
            .mockResolvedValueOnce({ data: ['fresh'] });

        const page = await options.queryFn({ pageParam: 'expired', signal: new AbortController().signal });

        expect(getDiscoverTransactions.mock.calls.map(([, cursor]) => cursor)).toEqual(['expired', '']);
        expect(page).toEqual({ data: ['fresh'], restarted: true });
        expect(options.select({ pageParams: ['', 'expired'], pages: [{ data: ['stale'] }, page] })).toEqual(['fresh']);
    });

    test('appends batches in fetch order without re-sorting across them', () => {
        render(createElement(DiscoverTransactions));

        expect(
            getQueryOptions().select({
                pageParams: ['', 'next'],
                pages: [{ data: ['older-batch'] }, { data: ['newer-item-in-later-batch'] }],
            }),
        ).toEqual(['older-batch', 'newer-item-in-later-batch']);
    });
});
