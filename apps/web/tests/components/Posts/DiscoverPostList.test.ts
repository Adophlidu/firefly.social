// @vitest-environment jsdom

import { type SocialDiscoverSource, Source } from '@dimensiondev/enums';
import { createIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const {
    discoverPosts,
    getPostItemContent,
    listData,
    refreshState,
    useHomeFeedInitialData,
    useMultiInfiniteQueryPageable,
    viewerState,
} = vi.hoisted(() => ({
    discoverPosts: vi.fn(),
    getPostItemContent: vi.fn(() => null),
    listData: [] as unknown[],
    refreshState: { pending: false, refreshedSources: [] as SocialDiscoverSource[] },
    useHomeFeedInitialData: vi.fn(({ initialData }) => (initialData ? { initialData, initialDataUpdatedAt: 42 } : {})),
    useMultiInfiniteQueryPageable: vi.fn(() => ({
        data: [] as unknown[],
        fetchNextPage: vi.fn(),
        hasNextPage: true,
        refetch: vi.fn(),
    })),
    viewerState: {
        identityKey: 'Farcaster:anonymous',
        profileIds: {},
        refreshSources: [] as SocialDiscoverSource[],
    },
}));

vi.mock('@dimensiondev/hooks/useMultiInfiniteQueryPageable', () => ({ useMultiInfiniteQueryPageable }));
vi.mock('@dimensiondev/hooks/useRefetchWhenReady', () => ({ useRefetchWhenReady: vi.fn() }));
vi.mock('#/components/ListInPage.js', () => ({
    ListInPage: ({
        queryResult,
        VirtualListProps,
    }: {
        queryResult: { data: unknown[]; hasNextPage: boolean };
        VirtualListProps: { initialItemCount?: number; itemContent: (index: number, item: unknown) => unknown };
    }) => {
        listQueryResult = queryResult;
        listInitialItemCount = VirtualListProps.initialItemCount;
        if (queryResult.data[0]) VirtualListProps.itemContent(0, queryResult.data[0]);
        return null;
    },
}));
vi.mock('#/components/VirtualList/getPostItemContent.js', () => ({ getPostItemContent }));
vi.mock('#/helpers/resolveSocialMediaProvider.js', () => ({
    resolveSocialMediaProvider: () => ({ discoverPosts }),
}));
vi.mock('#/hooks/useHomeFeedInitialData.js', () => ({ useHomeFeedInitialData }));
vi.mock('#/hooks/usePostNewItems.js', () => ({ usePostNewItems: () => ({ count: 0, onShow: vi.fn() }) }));
vi.mock('#/hooks/useRefreshDiscoverPostSources.js', () => ({
    useDiscoverPostViewerState: () => viewerState,
    useRefreshDiscoverPostSources: () => ({
        isRefreshing: refreshState.pending,
        refreshedSources: refreshState.refreshedSources,
    }),
}));

import { DiscoverPostList, DiscoverPostListFallback } from '#/components/Posts/DiscoverPostList.js';
import type { DiscoverFeedInitialData } from '#/helpers/buildDiscoverFeedInitialData.js';
import type { Post } from '#/providers/types/SocialMedia.js';

const post = { postId: 'post-1', source: Source.Farcaster } as Post;
const initialFeedPage = { pageParams: ['initial'], pages: [] } as unknown as DiscoverFeedInitialData;
const fallbackInitialFeedPage = {
    pageParams: ['initial'],
    pages: [createPageable([post], createIndicator())],
} as DiscoverFeedInitialData;
const sources: SocialDiscoverSource[] = [Source.Farcaster];
let listQueryResult: { data: unknown[]; hasNextPage: boolean } | undefined;
let listInitialItemCount: number | undefined;

describe('DiscoverPostList', () => {
    beforeEach(() => {
        listData.splice(0, listData.length, post);
        listQueryResult = undefined;
        listInitialItemCount = undefined;
        refreshState.pending = false;
        refreshState.refreshedSources = [];
        viewerState.identityKey = 'Farcaster:anonymous';
        viewerState.refreshSources = [];
        getPostItemContent.mockClear();
        useMultiInfiniteQueryPageable.mockClear();
        useMultiInfiniteQueryPageable.mockImplementation(() => ({
            data: listData,
            fetchNextPage: vi.fn(),
            hasNextPage: true,
            refetch: vi.fn(),
        }));
        discoverPosts.mockReset();
        discoverPosts.mockResolvedValue({ data: [], indicator: { id: '', size: 10 } });
    });

    afterEach(cleanup);

    test('renders the first seeded posts without starting the client query', () => {
        render(
            createElement(DiscoverPostListFallback, {
                initialFeedSeed: { data: fallbackInitialFeedPage, status: 'complete' },
                source: Source.Posts,
                sources,
            }),
        );

        expect(useMultiInfiniteQueryPageable).not.toHaveBeenCalled();
        expect(listQueryResult).toMatchObject({ data: [post], hasNextPage: false });
        expect(getPostItemContent).toHaveBeenCalledWith(0, post, expect.any(String), { disableAnimate: true });
    });

    test('disables the initial animation for the server-seeded screen', () => {
        render(
            createElement(DiscoverPostList, {
                initialFeedSeed: { data: initialFeedPage, status: 'complete' },
                source: Source.Posts,
                sources,
            }),
        );

        expect(getPostItemContent).toHaveBeenCalledWith(0, post, expect.any(String), { disableAnimate: true });
    });

    test('keeps animation enabled when new items are rendered without a seed', () => {
        render(
            createElement(DiscoverPostList, {
                initialFeedSeed: { data: undefined, status: 'complete' },
                source: Source.Posts,
                sources,
            }),
        );

        expect(getPostItemContent).toHaveBeenCalledWith(0, post, expect.any(String), { disableAnimate: false });
    });

    test('keys the query by normalized sources and anonymous viewer identity', () => {
        render(
            createElement(DiscoverPostList, {
                initialFeedSeed: { data: initialFeedPage, status: 'complete' },
                source: Source.Posts,
                sources,
            }),
        );

        expect(useMultiInfiniteQueryPageable).toHaveBeenCalledWith(
            ['posts', Source.Posts, 'discover', Source.Farcaster, `${Source.Farcaster}:anonymous`],
            [
                expect.objectContaining({
                    key: Source.Farcaster,
                    initialPageParam: expect.objectContaining({ size: 10 }),
                }),
            ],
            expect.any(Function),
            expect.objectContaining({
                initialData: initialFeedPage,
                initialDataUpdatedAt: 42,
                meta: { rscSeededByProp: true, viewerScoped: false },
                staleTime: 60_000,
            }),
        );
    });

    test('adopts viewer data from the live anonymous query instead of the RSC prop directly', () => {
        viewerState.identityKey = 'Farcaster:scope-1';
        viewerState.refreshSources = [Source.Farcaster];

        render(
            createElement(DiscoverPostList, {
                initialFeedSeed: { data: initialFeedPage, status: 'complete' },
                source: Source.Posts,
                sources,
            }),
        );

        expect(useHomeFeedInitialData).toHaveBeenCalledWith({
            anonymousQueryKey: ['posts', Source.Posts, 'discover', Source.Farcaster, `${Source.Farcaster}:anonymous`],
            initialData: initialFeedPage,
            isAnonymous: false,
        });
        expect(useMultiInfiniteQueryPageable).toHaveBeenLastCalledWith(
            expect.any(Array),
            expect.any(Array),
            expect.any(Function),
            expect.objectContaining({ staleTime: Infinity }),
        );
    });

    test('uses the short freshness window for a partial seed without forcing a hydration request', () => {
        render(
            createElement(DiscoverPostList, {
                initialFeedSeed: { data: initialFeedPage, status: 'partial' },
                source: Source.Posts,
                sources,
            }),
        );

        expect(useMultiInfiniteQueryPageable).toHaveBeenCalledWith(
            expect.any(Array),
            expect.any(Array),
            expect.any(Function),
            expect.objectContaining({ initialData: initialFeedPage, staleTime: 10_000 }),
        );
    });

    test('blocks pagination until logged-source cursors are refreshed', () => {
        refreshState.pending = true;

        render(
            createElement(DiscoverPostList, {
                initialFeedSeed: { data: initialFeedPage, status: 'complete' },
                source: Source.Posts,
                sources,
            }),
        );

        expect(listQueryResult?.hasNextPage).toBe(false);
    });

    test('keeps all 30 seeded posts available while limiting the SSR-visible window to 10', () => {
        listData.splice(
            0,
            listData.length,
            ...Array.from({ length: 30 }, (_, index) => ({
                ...post,
                postId: `post-${index}`,
            })),
        );

        render(
            createElement(DiscoverPostList, {
                initialFeedSeed: { data: initialFeedPage, status: 'complete' },
                source: Source.Posts,
                sources,
            }),
        );

        expect(listData).toHaveLength(30);
        expect(listInitialItemCount).toBe(10);
    });

    test('forces the anonymous query path to ignore any populated provider holder', async () => {
        render(
            createElement(DiscoverPostList, {
                initialFeedSeed: { data: initialFeedPage, status: 'complete' },
                source: Source.Posts,
                sources,
            }),
        );
        type DiscoverProvider = {
            queryFn: (options: { indicator: undefined; pageParam: undefined; signal: AbortSignal }) => Promise<unknown>;
        };
        const call = useMultiInfiniteQueryPageable.mock.calls.at(-1) as unknown as
            | [unknown, DiscoverProvider[]]
            | undefined;
        const provider = call?.[1]?.[0];

        expect(provider).toBeDefined();
        await provider?.queryFn({
            indicator: undefined,
            pageParam: undefined,
            signal: new AbortController().signal,
        });

        expect(discoverPosts).toHaveBeenCalledWith(undefined, expect.any(AbortSignal), { withSession: false });
    });

    test('uses an authenticated cursor only after that source first-page refresh succeeds', async () => {
        refreshState.refreshedSources = [Source.Farcaster];
        render(
            createElement(DiscoverPostList, {
                initialFeedSeed: { data: initialFeedPage, status: 'complete' },
                source: Source.Posts,
                sources,
            }),
        );
        type DiscoverProvider = {
            queryFn: (options: { indicator: undefined; pageParam: undefined; signal: AbortSignal }) => Promise<unknown>;
        };
        const call = useMultiInfiniteQueryPageable.mock.calls.at(-1) as unknown as
            | [unknown, DiscoverProvider[]]
            | undefined;

        await call?.[1]?.[0]?.queryFn({
            indicator: undefined,
            pageParam: undefined,
            signal: new AbortController().signal,
        });

        expect(discoverPosts).toHaveBeenCalledWith(undefined, expect.any(AbortSignal), { withSession: true });
    });
});
