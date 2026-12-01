// @vitest-environment jsdom

import { AsyncStatus, Source } from '@dimensiondev/enums';
import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { NullComponent } from '@tests/fixtures/components.js';

const { fireflyStore, getFollowingTransactions, state, useMultiInfiniteQueryPageable, usePersistHydrated } = vi.hoisted(
    () => {
        const state = {
            hydrated: false,
            session: null as null | { profileId: string },
            status: 'idle' as AsyncStatus,
        };
        return {
            fireflyStore: {
                key: 'firefly',
                use: { currentProfileSession: () => state.session, status: () => state.status },
            },
            getFollowingTransactions: vi.fn(async () => ({ data: [] })),
            state,
            useMultiInfiniteQueryPageable: vi.fn(() => ({ data: [] })),
            usePersistHydrated: vi.fn(() => state.hydrated),
        };
    },
);

vi.mock('@dimensiondev/hooks/useMultiInfiniteQueryPageable', () => ({ useMultiInfiniteQueryPageable }));
vi.mock('#/components/FeedLoadingIndicator.js', () => ({ FeedLoadingIndicator: NullComponent }));
vi.mock('#/components/ListInPage.js', () => ({ ListInPage: NullComponent }));
vi.mock('#/components/NotLoginFallback.js', () => ({ NotLoginFallback: NullComponent }));
vi.mock('#/components/Transactions/getTransactions.js', () => ({ getFollowingTransactions }));
vi.mock('#/components/Transactions/getTransactionsItemContent.js', () => ({
    getTransactionsItemContent: vi.fn(),
}));
vi.mock('#/hooks/usePersistHydrated.js', () => ({ usePersistHydrated }));
vi.mock('#/store/useProfileStore/useFireflyProfileStore.js', () => ({ useFireflyProfileStore: fireflyStore }));
vi.mock('#/store/useTradesTypeFilterStore.js', () => ({
    TradesFilterNamespace: { Following: 'following' },
    useTradesTypeFilterStore: () => ({ selectedTypes: [] }),
}));
vi.mock('#/store/useTransactionsStore.js', () => ({
    useTransactionsStateStore: () => ({ selectedChainId: 0 }),
}));

import { FollowingTransactions } from '#/components/Transactions/FollowingTransactions.js';
import { TRADES_FEED_TIMEOUT_MS } from '#/constants/homeFeed.js';

describe('FollowingTransactions', () => {
    beforeEach(() => {
        state.hydrated = false;
        state.session = null;
        state.status = AsyncStatus.Idle;
        getFollowingTransactions.mockClear();
        useMultiInfiniteQueryPageable.mockClear();
        usePersistHydrated.mockClear();
    });

    afterEach(cleanup);

    test('only waits for Firefly and does not mount a query without its session', () => {
        const view = render(createElement(FollowingTransactions));
        expect(usePersistHydrated).toHaveBeenCalledOnce();
        expect(usePersistHydrated).toHaveBeenCalledWith(fireflyStore);
        expect(useMultiInfiniteQueryPageable).not.toHaveBeenCalled();

        state.hydrated = true;
        view.rerender(createElement(FollowingTransactions));
        expect(useMultiInfiniteQueryPageable).not.toHaveBeenCalled();
    });

    test('forwards the trades deadline and cancellation after Firefly is ready', async () => {
        state.hydrated = true;
        state.session = { profileId: 'private-firefly-id' };
        render(createElement(FollowingTransactions));

        const calls = useMultiInfiniteQueryPageable.mock.calls as unknown as Array<
            [
                unknown[],
                Array<{ key: string; timeout: number; queryFn: (options: { signal: AbortSignal }) => unknown }>,
                unknown,
                { throwOnAllFailed?: boolean },
            ]
        >;
        const call = calls[0]!;
        const [queryKey, queries] = call;
        expect(JSON.stringify(queryKey)).not.toContain('private-firefly-id');
        expect(queries.map(({ key, timeout }) => ({ key, timeout }))).toEqual([
            { key: Source.Swap, timeout: TRADES_FEED_TIMEOUT_MS },
            { key: Source.Perps, timeout: TRADES_FEED_TIMEOUT_MS },
        ]);
        expect(call[3]).toMatchObject({ throwOnAllFailed: true });

        const signal = new AbortController().signal;
        await queries[0]!.queryFn({ signal });
        expect(getFollowingTransactions).toHaveBeenCalledWith(Source.Swap, undefined, undefined, signal);
    });

    test('keeps the private query unmounted while the Firefly account is switching', () => {
        state.hydrated = true;
        state.session = { profileId: 'old-private-id' };
        state.status = AsyncStatus.Pending;
        render(createElement(FollowingTransactions));

        expect(useMultiInfiniteQueryPageable).not.toHaveBeenCalled();
        expect(getFollowingTransactions).not.toHaveBeenCalled();
    });
});
