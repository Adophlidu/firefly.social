import { ActivitiesPlatform, AsyncStatus, Source } from '@dimensiondev/enums';
import { createIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const {
    getActivitiesItemContent,
    getForYouActivities,
    listInPage,
    state,
    useHomeFeedInitialData,
    useMultiInfiniteQueryPageable,
    useRefreshDiscoverActivitySources,
} = vi.hoisted(() => ({
    getActivitiesItemContent: vi.fn(),
    getForYouActivities: vi.fn(),
    listInPage: vi.fn(),
    state: {
        mounted: false,
        refresh: {
            isRefreshing: false,
            refreshedSources: [] as Array<Source.Article | Source.DAOs>,
        },
        session: null as { profileId: string } | null,
    },
    useHomeFeedInitialData: vi.fn(({ initialData }) => (initialData ? { initialData, initialDataUpdatedAt: 42 } : {})),
    useMultiInfiniteQueryPageable: vi.fn(() => ({ data: [], hasNextPage: true })),
    useRefreshDiscoverActivitySources: vi.fn(() => state.refresh),
}));

vi.mock('@dimensiondev/hooks/useMultiInfiniteQueryPageable', () => ({ useMultiInfiniteQueryPageable }));
vi.mock('@dimensiondev/hooks/useMounted', () => ({ useMounted: () => state.mounted }));
vi.mock('#/components/Activities/getActivities.js', () => ({ getForYouActivities }));
vi.mock('#/components/Activities/getActivitiesItemContent.js', () => ({ getActivitiesItemContent }));
vi.mock('#/components/ListInPage.js', () => ({ ListInPage: listInPage }));
vi.mock('#/hooks/useHomeFeedInitialData.js', () => ({ useHomeFeedInitialData }));
vi.mock('#/hooks/useRefreshDiscoverActivitySources.js', () => ({ useRefreshDiscoverActivitySources }));
vi.mock('#/store/useProfileStore/useFireflyProfileStore.js', () => ({
    useFireflyProfileStore: {
        use: {
            currentProfileSession: () => state.session,
            status: () => AsyncStatus.Idle,
        },
    },
}));

import type { DiscoverActivitiesInitialData } from '#/app/[locale]/(normal)/(tabs)/(home)/(discover)/activities/getDiscoverActivitiesPageData.js';
import { ForYouActivities, ForYouActivitiesFallback } from '#/components/Activities/ForYouActivities.js';
import { HOME_PERSONALIZED_FEED_TIMEOUT_MS } from '#/constants/homeFeed.js';
import type { ActivitiesItem } from '#/providers/types/Firefly.js';

const activity = { id: 'activity-1', source: Source.Article } as ActivitiesItem;
const initialData = {
    pageParams: [''],
    pages: [createPageable([activity], createIndicator())],
} as DiscoverActivitiesInitialData;

describe('ForYouActivities', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        state.mounted = false;
        state.refresh = { isRefreshing: false, refreshedSources: [] };
        state.session = null;
    });

    test('renders seeded activities without starting the client query', () => {
        renderToStaticMarkup(
            createElement(ForYouActivitiesFallback, {
                initialFeedSeed: { data: initialData, status: 'complete' },
            }),
        );

        expect(useMultiInfiniteQueryPageable).not.toHaveBeenCalled();
        const props = listInPage.mock.calls[0]?.[0];
        expect(props.queryResult).toMatchObject({ data: [activity], hasNextPage: false });
        props.VirtualListProps.itemContent(0, activity);
        expect(getActivitiesItemContent).toHaveBeenCalledWith(0, activity, expect.any(String));
    });

    test('sets the personalized deadline and forwards query cancellation', async () => {
        renderToStaticMarkup(
            createElement(ForYouActivities, {
                activePlatforms: [ActivitiesPlatform.Snapshot, ActivitiesPlatform.Paragraph],
                language: 'en',
                selectedPlatforms: [],
            }),
        );

        const queries = (
            useMultiInfiniteQueryPageable.mock.calls[0] as unknown as [
                unknown,
                Array<{
                    initialPageParam?: ReturnType<typeof createIndicator>;
                    timeout?: number;
                    queryFn: (options: {
                        indicator?: ReturnType<typeof createIndicator>;
                        signal?: AbortSignal;
                    }) => Promise<unknown>;
                }>,
            ]
        )[1];
        expect(queries).toHaveLength(2);
        expect(queries.map((query) => query.timeout)).toEqual([
            HOME_PERSONALIZED_FEED_TIMEOUT_MS,
            HOME_PERSONALIZED_FEED_TIMEOUT_MS,
        ]);
        expect(queries.map((query) => query.initialPageParam?.size)).toEqual([5, 5]);

        const indicator = createIndicator(undefined, '', 5);
        const signal = new AbortController().signal;
        await queries[0]?.queryFn({ indicator, signal });

        expect(getForYouActivities).toHaveBeenCalledWith(Source.Article, undefined, undefined, {
            indicator,
            language: 'en',
            signal,
            withSession: false,
        });
    });

    test('keeps pagination anonymous until the selected source first page is reconciled', async () => {
        state.mounted = true;
        state.session = { profileId: 'private-account-id' };
        state.refresh = { isRefreshing: true, refreshedSources: [] };

        renderToStaticMarkup(
            createElement(ForYouActivities, {
                activePlatforms: [ActivitiesPlatform.Paragraph],
                language: 'en',
                selectedPlatforms: [ActivitiesPlatform.Paragraph],
            }),
        );

        const [queryKey, queries, , options] = useMultiInfiniteQueryPageable.mock.calls[0] as unknown as [
            unknown[],
            Array<{
                initialPageParam?: ReturnType<typeof createIndicator>;
                queryFn: (options: {
                    indicator?: ReturnType<typeof createIndicator>;
                    signal?: AbortSignal;
                }) => Promise<unknown>;
            }>,
            unknown,
            { meta?: Record<string, unknown>; staleTime: number },
        ];
        expect(JSON.stringify(queryKey)).not.toContain('private-account-id');
        expect(queries).toHaveLength(1);
        expect(queries[0]?.initialPageParam?.size).toBe(10);
        expect(options.meta?.viewerScoped).toBe(true);
        expect(options.staleTime).toBe(Infinity);
        expect(listInPage.mock.calls[0]?.[0].queryResult.hasNextPage).toBe(false);

        const indicator = createIndicator(undefined, '', 10);
        await queries[0]?.queryFn({ indicator });
        expect(getForYouActivities).toHaveBeenCalledWith(
            Source.Article,
            [ActivitiesPlatform.Paragraph],
            undefined,
            expect.objectContaining({ indicator, withSession: false }),
        );

        vi.clearAllMocks();
        state.refresh = { isRefreshing: false, refreshedSources: [Source.Article] };
        renderToStaticMarkup(
            createElement(ForYouActivities, {
                activePlatforms: [ActivitiesPlatform.Paragraph],
                language: 'en',
                selectedPlatforms: [ActivitiesPlatform.Paragraph],
            }),
        );
        const [, reconciledQueries] = useMultiInfiniteQueryPageable.mock.calls[0] as unknown as [
            unknown,
            Array<{
                queryFn: (options: { indicator?: ReturnType<typeof createIndicator> }) => Promise<unknown>;
            }>,
        ];
        await reconciledQueries[0]?.queryFn({ indicator });
        expect(getForYouActivities).toHaveBeenCalledWith(
            Source.Article,
            [ActivitiesPlatform.Paragraph],
            undefined,
            expect.objectContaining({ indicator, withSession: true }),
        );
    });
});
