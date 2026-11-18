import { AsyncStatus, Locale } from '@dimensiondev/enums';
import { createIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const {
    getDiscoverBetsFeed,
    listInPage,
    loading,
    predictionActivityItem,
    state,
    useHomeFeedInitialData,
    usePersonalizedFeedReconciliation,
    useSuspenseInfiniteQuery,
} = vi.hoisted(() => ({
    getDiscoverBetsFeed: vi.fn(),
    listInPage: vi.fn(),
    loading: vi.fn(() => null),
    predictionActivityItem: vi.fn(),
    state: {
        hydrated: false,
        refresh: { isPersonalized: false, isRefreshing: false },
        session: null as { profileId: string } | null,
    },
    useHomeFeedInitialData: vi.fn(({ initialData }) => (initialData ? { initialData, initialDataUpdatedAt: 42 } : {})),
    usePersonalizedFeedReconciliation: vi.fn(() => state.refresh),
    useSuspenseInfiniteQuery: vi.fn(() => ({ data: [], isFetchedAfterMount: false, isFetching: false })),
}));

vi.mock('#/hooks/usePersistHydrated.js', () => ({ usePersistHydrated: () => state.hydrated }));
vi.mock('@dimensiondev/ui/Loading', () => ({ Loading: loading }));
vi.mock('@tanstack/react-query', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@tanstack/react-query')>()),
    useSuspenseInfiniteQuery,
}));
vi.mock('#/components/ListInPage.js', () => ({ ListInPage: listInPage }));
vi.mock('#/components/Prediction/PredictionActivityItem.js', () => ({
    PredictionActivityItem: predictionActivityItem,
}));
vi.mock('#/hooks/useFeedCursorRecovery.js', () => ({ useFeedCursorRecovery: vi.fn() }));
vi.mock('#/hooks/useHomeFeedInitialData.js', () => ({ useHomeFeedInitialData }));
vi.mock('#/hooks/useLocale.js', () => ({ useLocale: () => Locale.en }));
vi.mock('#/hooks/usePersonalizedFeedReconciliation.js', () => ({ usePersonalizedFeedReconciliation }));
vi.mock('#/providers/firefly/feed/getDiscoverBetsFeed.js', () => ({ getDiscoverBetsFeed }));
vi.mock('#/store/useProfileStore/useFireflyProfileStore.js', () => ({
    useFireflyProfileStore: {
        use: {
            currentProfileSession: () => state.session,
            status: () => AsyncStatus.Idle,
        },
    },
}));

import {
    DiscoverPredictionTimeline,
    DiscoverPredictionTimelineFallback,
} from '#/components/Prediction/DiscoverPredictionTimeline.js';
import { FetchError } from '#/constants/error.js';
import type { BetsActivity } from '#/providers/types/Firefly.js';

interface CapturedQueryOptions {
    initialData?: unknown;
    initialDataUpdatedAt?: number;
    meta?: Record<string, unknown>;
    queryFn: (options: { pageParam: string; signal: AbortSignal }) => Promise<unknown>;
    queryKey: unknown[];
    select: (data: { pageParams: string[]; pages: unknown[] }) => unknown[];
    staleTime?: number;
}

const initialData = {
    pageParams: [''],
    pages: [createPageable([], createIndicator())],
};
const activity = { slug: 'prediction-1' } as BetsActivity;
const fallbackInitialData = {
    pageParams: [''],
    pages: [createPageable([activity], createIndicator())],
};

function getQueryOptions() {
    return (useSuspenseInfiniteQuery.mock.calls as unknown as Array<[CapturedQueryOptions]>)[0]![0];
}

describe('DiscoverPredictionTimeline', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        state.hydrated = false;
        state.refresh = { isPersonalized: false, isRefreshing: false };
        state.session = null;
        getDiscoverBetsFeed.mockImplementation((options) => Promise.resolve(createPageable([], options.indicator)));
    });

    test('renders seeded predictions without starting the client query', () => {
        renderToStaticMarkup(
            createElement(DiscoverPredictionTimelineFallback, {
                initialFeedSeed: { data: fallbackInitialData, status: 'complete' },
            }),
        );

        expect(useSuspenseInfiniteQuery).not.toHaveBeenCalled();
        const props = listInPage.mock.calls[0]?.[0];
        expect(props.queryResult).toMatchObject({ data: [activity], hasNextPage: false });
        renderToStaticMarkup(props.VirtualListProps.itemContent(0, activity));
        expect(predictionActivityItem).toHaveBeenCalledWith(expect.objectContaining({ activity }), undefined);
    });

    test('uses the RSC seed without making the anonymous query immediately stale', () => {
        renderToStaticMarkup(
            createElement(DiscoverPredictionTimeline, {
                initialFeedSeed: { data: initialData, status: 'complete' },
            }),
        );

        const options = getQueryOptions();
        expect(options).toMatchObject({
            initialData,
            meta: { rscSeededByProp: true },
            queryKey: ['bets', 'list', 'discover', 'anonymous', Locale.en],
            staleTime: 60_000,
        });
        expect(getDiscoverBetsFeed).not.toHaveBeenCalled();
    });

    test('shows a loading state for an empty partial seed instead of the no-results fallback', () => {
        renderToStaticMarkup(
            createElement(DiscoverPredictionTimelineFallback, {
                initialFeedSeed: { data: initialData, status: 'partial' },
            }),
        );

        expect(loading).toHaveBeenCalled();
        expect(listInPage).not.toHaveBeenCalled();
    });

    test('refetches a partial seed immediately and marks the empty list as fetching', () => {
        renderToStaticMarkup(
            createElement(DiscoverPredictionTimeline, {
                initialFeedSeed: { data: initialData, status: 'partial' },
            }),
        );

        expect(getQueryOptions().staleTime).toBe(0);
        expect(listInPage.mock.calls[0]?.[0].queryResult).toMatchObject({
            data: [],
            isFetching: true,
        });
    });

    test('keeps pagination anonymous until the personalized first page is reconciled', async () => {
        state.hydrated = true;
        state.session = { profileId: 'private-account-id' };
        state.refresh = { isPersonalized: false, isRefreshing: true };
        renderToStaticMarkup(
            createElement(DiscoverPredictionTimeline, {
                initialFeedSeed: { data: initialData, status: 'complete' },
            }),
        );

        const options = getQueryOptions();
        expect(JSON.stringify(options.queryKey)).not.toContain('private-account-id');
        expect(options.initialDataUpdatedAt).toBe(42);
        expect(options.meta?.viewerScoped).toBe(true);
        expect(options.staleTime).toBe(Infinity);
        expect(listInPage.mock.calls[0]?.[0].queryResult.hasNextPage).toBe(false);

        const signal = new AbortController().signal;
        await options.queryFn({ pageParam: '', signal });
        expect(getDiscoverBetsFeed).toHaveBeenCalledWith(
            expect.objectContaining({
                indicator: expect.objectContaining({ size: 10 }),
                locale: Locale.en,
                signal: expect.any(AbortSignal),
                withSession: false,
            }),
        );

        vi.clearAllMocks();
        state.refresh = { isPersonalized: true, isRefreshing: false };
        renderToStaticMarkup(
            createElement(DiscoverPredictionTimeline, {
                initialFeedSeed: { data: initialData, status: 'complete' },
            }),
        );
        await getQueryOptions().queryFn({ pageParam: 'personalized-cursor', signal });
        expect(getDiscoverBetsFeed).toHaveBeenCalledWith(expect.objectContaining({ withSession: true }));
    });

    test('restarts from the first page when a load-more cursor expired', async () => {
        renderToStaticMarkup(
            createElement(DiscoverPredictionTimeline, {
                initialFeedSeed: { data: initialData, status: 'complete' },
            }),
        );
        const options = getQueryOptions();
        getDiscoverBetsFeed.mockReset();
        getDiscoverBetsFeed
            .mockRejectedValueOnce(
                new FetchError(
                    'failed to fetch',
                    'https://example.com/v2/feed/discover/bets',
                    400,
                    'Bad Request',
                    JSON.stringify({ code: 2800, error: ['Cursor expired; refresh without cursor'] }),
                ),
            )
            .mockImplementationOnce((request) => Promise.resolve(createPageable([activity], request.indicator)));

        const page = await options.queryFn({ pageParam: 'expired-cursor', signal: new AbortController().signal });

        expect(getDiscoverBetsFeed.mock.calls.map(([request]) => request.indicator.id)).toEqual(['expired-cursor', '']);
        expect(page).toMatchObject({ data: [activity], restarted: true });
        expect(
            options.select({
                pageParams: ['', 'expired-cursor'],
                pages: [createPageable([{ slug: 'stale' }], createIndicator()), page],
            }),
        ).toEqual([activity]);
    });
});
