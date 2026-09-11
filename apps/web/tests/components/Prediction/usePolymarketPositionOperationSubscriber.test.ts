// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { createIndicator, createPageable, type Pageable } from '@dimensiondev/utils/pageable';
import { createElement, type PropsWithChildren } from 'react';
import { afterEach, beforeEach, describe, expect, it, type Mock, vi } from 'vitest';

import { createPredictionPosition } from '@tests/fixtures/prediction.js';
import { createTestQueryClient } from '@tests/fixtures/queryClient.js';

import { usePolymarketPositionOperationSubscriber } from '#/components/Prediction/usePolymarketPositionOperationSubscriber.js';
import { useGlobalState } from '#/store/useGlobalStore.js';
import type { PredictionPositionDataForUI } from '#/types/prediction.js';

const PROXY = '0x1111111111111111111111111111111111111111';
const OTHER_WALLET = '0x2222222222222222222222222222222222222222';
const CURRENT_KEY = ['bets', 'positions', 'user', 'current', 'polymarket'];
const PREFIX_KEY = ['bets', 'positions', 'user'];
const INDICATOR = createIndicator(undefined, '');

const SELL_PAYLOAD = {
    action: 'sell',
    address: PROXY,
    conditionId: 'cond-1',
    tokenId: 'token-yes',
    outcomeLabel: 'Yes',
    shares: 10,
    fullSell: true,
} as const;

function publishPositionOperation(data: unknown) {
    useGlobalState.getState().publishWalletEvent('position-operation', data);
}

function currentRows(queryClient: QueryClient): PredictionPositionDataForUI[] {
    const data = queryClient.getQueryData(CURRENT_KEY) as
        | { pages: Array<Pageable<PredictionPositionDataForUI>> }
        | undefined;
    return data?.pages[0]?.data ?? [];
}

describe('usePolymarketPositionOperationSubscriber', () => {
    let queryClient: QueryClient;
    let queryFn: Mock<() => Pageable<PredictionPositionDataForUI>>;
    let page: Pageable<PredictionPositionDataForUI>;

    beforeEach(() => {
        vi.useFakeTimers();
        queryClient = createTestQueryClient();
        page = createPageable(
            [createPredictionPosition({ conditionId: 'cond-1', tokenId: 'token-yes', shares: 10 })],
            INDICATOR,
        );
        queryFn = vi.fn(() => page);
    });
    afterEach(() => {
        queryClient.clear();
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    function wrapper({ children }: PropsWithChildren) {
        return createElement(QueryClientProvider, { client: queryClient }, children);
    }

    async function renderAndSeed() {
        await queryClient.prefetchInfiniteQuery({
            queryKey: CURRENT_KEY,
            queryFn: () => queryFn(),
            initialPageParam: '',
            getNextPageParam: () => undefined,
        });
        return renderHook(
            () =>
                usePolymarketPositionOperationSubscriber({
                    enabled: true,
                    proxyAddress: PROXY,
                    targets: [{ queryKey: CURRENT_KEY, shape: 'infinite' }],
                    fallbackRefetchKeyPrefix: PREFIX_KEY,
                }),
            { wrapper },
        );
    }

    it('removes the sold row optimistically and refetches', async () => {
        const refetchSpy = vi.spyOn(queryClient, 'refetchQueries');
        const { unmount } = await renderAndSeed();

        await act(async () => {
            publishPositionOperation(SELL_PAYLOAD);
        });

        expect(currentRows(queryClient)).toEqual([]);
        expect(refetchSpy).toHaveBeenCalledWith({ queryKey: CURRENT_KEY, exact: true, type: 'all' });
        unmount();
    });

    it('shrinks the row on a partial sell', async () => {
        const { unmount } = await renderAndSeed();

        await act(async () => {
            publishPositionOperation({ ...SELL_PAYLOAD, shares: 4, fullSell: false });
        });

        expect(currentRows(queryClient)[0]?.shares).toBe(6);
        unmount();
    });

    it('skips sells from another wallet entirely', async () => {
        const refetchSpy = vi.spyOn(queryClient, 'refetchQueries');
        const { unmount } = await renderAndSeed();

        await act(async () => {
            publishPositionOperation({ ...SELL_PAYLOAD, address: OTHER_WALLET });
        });

        expect(currentRows(queryClient)[0]?.shares).toBe(10);
        expect(refetchSpy).not.toHaveBeenCalled();
        unmount();
    });

    it('falls back to a prefix refetch for legacy payloads without touching the cache', async () => {
        const refetchSpy = vi.spyOn(queryClient, 'refetchQueries');
        const { unmount } = await renderAndSeed();

        await act(async () => {
            publishPositionOperation({ action: 'sell', address: PROXY }); // old wallet deploy
        });

        expect(currentRows(queryClient)[0]?.shares).toBe(10);
        expect(refetchSpy).toHaveBeenCalledTimes(1);
        expect(refetchSpy).toHaveBeenCalledWith({ queryKey: PREFIX_KEY });
        unmount();
    });

    it('runs the fallback refetch on buy while sell polls keep running', async () => {
        const refetchSpy = vi.spyOn(queryClient, 'refetchQueries');
        const { unmount } = await renderAndSeed();

        await act(async () => {
            publishPositionOperation(SELL_PAYLOAD);
        });
        expect(queryFn).toHaveBeenCalledTimes(2); // seed + first poll refetch

        await act(async () => {
            publishPositionOperation({ action: 'buy', address: PROXY });
        });
        expect(refetchSpy).toHaveBeenCalledWith({ queryKey: PREFIX_KEY });

        // The sell poll is NOT cancelled — timer cycles keep refetching, plus the
        // one fallback refetch from the buy itself ('all'-scoped by default).
        await act(async () => {
            await vi.advanceTimersByTimeAsync(6_000);
        });
        expect(queryFn).toHaveBeenCalledTimes(5); // seed + poll + fallback + 2 timer cycles
        unmount();
    });

    it('stops refetching when unmounted mid-poll', async () => {
        const { unmount } = await renderAndSeed();

        await act(async () => {
            publishPositionOperation(SELL_PAYLOAD);
        });
        expect(queryFn).toHaveBeenCalledTimes(2);
        expect(currentRows(queryClient)).toEqual([]);

        unmount();
        await act(async () => {
            await vi.advanceTimersByTimeAsync(60_000);
        });
        expect(queryFn).toHaveBeenCalledTimes(2);
    });

    it('supersedes the previous poll when the same position is sold twice', async () => {
        const { unmount } = await renderAndSeed();

        await act(async () => {
            publishPositionOperation(SELL_PAYLOAD);
        });
        await act(async () => {
            publishPositionOperation(SELL_PAYLOAD);
        });
        expect(queryFn).toHaveBeenCalledTimes(3); // seed + one refetch per sell

        // Only the second sell's poll chain survives: one refetch per interval.
        await act(async () => {
            await vi.advanceTimersByTimeAsync(3_000);
        });
        expect(queryFn).toHaveBeenCalledTimes(4);
        await act(async () => {
            await vi.advanceTimersByTimeAsync(3_000);
        });
        expect(queryFn).toHaveBeenCalledTimes(5);
        expect(currentRows(queryClient)).toEqual([]);

        unmount();
    });
});
