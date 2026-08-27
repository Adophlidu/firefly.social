import { AsyncStatus, Source } from '@dimensiondev/enums';
import { createIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const {
    getLensWorldCupPosts,
    orbTimelineCell,
    state,
    useHomeFeedInitialData,
    usePersonalizedFeedReconciliation,
    useSuspenseInfiniteQuery,
} = vi.hoisted(() => ({
    getLensWorldCupPosts: vi.fn(),
    orbTimelineCell: vi.fn(() => null),
    state: {
        listProps: undefined as
            | {
                  queryResult: { data: Array<{ postId: string }>; hasNextPage: boolean };
                  VirtualListProps: {
                      initialItemCount?: number;
                      itemContent: (index: number, post: { postId: string }) => unknown;
                  };
              }
            | undefined,
        mounted: false,
        refresh: { isPersonalized: false, isRefreshing: false },
        session: null as { profileId: string } | null,
    },
    useHomeFeedInitialData: vi.fn(({ initialData }) => (initialData ? { initialData, initialDataUpdatedAt: 42 } : {})),
    usePersonalizedFeedReconciliation: vi.fn(() => state.refresh),
    useSuspenseInfiniteQuery: vi.fn(() => ({ data: [{ postId: 'post' }], hasNextPage: true })),
}));

vi.mock('@dimensiondev/hooks/useMounted', () => ({ useMounted: () => state.mounted }));
vi.mock('@tanstack/react-query', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@tanstack/react-query')>()),
    useSuspenseInfiniteQuery,
}));
vi.mock('#/components/ListInPage.js', () => ({
    ListInPage: (props: NonNullable<typeof state.listProps>) => {
        state.listProps = props;
        const post = props.queryResult.data[0];
        return post ? (props.VirtualListProps.itemContent(0, post) as ReactNode) : null;
    },
}));
vi.mock('#/components/Posts/OrbTimelineCell.js', () => ({ OrbTimelineCell: orbTimelineCell }));
vi.mock('#/hooks/useHomeFeedInitialData.js', () => ({ useHomeFeedInitialData }));
vi.mock('#/hooks/usePersonalizedFeedReconciliation.js', () => ({ usePersonalizedFeedReconciliation }));
vi.mock('#/providers/lens/getLensWorldCupPosts.js', () => ({ getLensWorldCupPosts }));
vi.mock('#/store/useProfileStore/useLensProfileStore.js', () => ({
    useLensProfileStore: {
        use: {
            currentProfileSession: () => state.session,
            status: () => AsyncStatus.Idle,
        },
    },
}));

import { WorldCupTimeline, WorldCupTimelineFallback } from '#/components/Prediction/WorldCupTimeline.js';
import type { WorldCupFeedInitialData } from '#/app/[locale]/(normal)/(home)/(discover)/world-cup-feed/getWorldCupFeedPageData.js';
import type { Post } from '#/providers/types/SocialMedia.js';

interface CapturedQueryOptions {
    initialData?: unknown;
    initialDataUpdatedAt?: number;
    meta?: Record<string, unknown>;
    queryFn: (options: { pageParam: string; signal: AbortSignal }) => Promise<unknown>;
    queryKey: unknown[];
    staleTime?: number;
}

const initialData: WorldCupFeedInitialData = {
    pageParams: [''],
    pages: [createPageable([{ postId: 'post', source: Source.Lens } as Post], createIndicator())],
};

function getQueryOptions() {
    return (useSuspenseInfiniteQuery.mock.calls as unknown as Array<[CapturedQueryOptions]>)[0]![0];
}

describe('WorldCupTimeline', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        state.listProps = undefined;
        state.mounted = false;
        state.refresh = { isPersonalized: false, isRefreshing: false };
        state.session = null;
        getLensWorldCupPosts.mockImplementation((indicator) => Promise.resolve(createPageable([], indicator)));
    });

    test('renders the RSC seed and disables its initial post animation', () => {
        renderToStaticMarkup(
            createElement(WorldCupTimeline, { initialFeedSeed: { data: initialData, status: 'complete' } }),
        );

        const options = getQueryOptions();
        expect(options).toMatchObject({
            initialData,
            meta: { rscSeededByProp: true },
            queryKey: ['posts', Source.Lens, 'orb-timeline', 'anonymous'],
            staleTime: 60_000,
        });
        expect(state.listProps?.VirtualListProps.initialItemCount).toBe(1);
        expect(orbTimelineCell).toHaveBeenCalledWith(
            expect.objectContaining({ disableAnimate: true, post: { postId: 'post' } }),
            undefined,
        );
    });

    test('renders seeded World Cup posts without starting the client query', () => {
        renderToStaticMarkup(
            createElement(WorldCupTimelineFallback, {
                initialFeedSeed: { data: initialData, status: 'complete' },
            }),
        );

        expect(useSuspenseInfiniteQuery).not.toHaveBeenCalled();
        expect(state.listProps?.queryResult).toMatchObject({ data: [{ postId: 'post' }], hasNextPage: false });
        expect(orbTimelineCell).toHaveBeenCalledWith(
            expect.objectContaining({ disableAnimate: true, post: expect.objectContaining({ postId: 'post' }) }),
            undefined,
        );
    });

    test('keeps pagination anonymous until the personalized first page is reconciled', async () => {
        state.mounted = true;
        state.session = { profileId: 'private-lens-id' };
        state.refresh = { isPersonalized: false, isRefreshing: true };
        renderToStaticMarkup(
            createElement(WorldCupTimeline, { initialFeedSeed: { data: initialData, status: 'complete' } }),
        );

        const options = getQueryOptions();
        expect(JSON.stringify(options.queryKey)).not.toContain('private-lens-id');
        expect(options.initialDataUpdatedAt).toBe(42);
        expect(options.meta?.viewerScoped).toBe(true);
        expect(options.staleTime).toBe(Infinity);
        expect(state.listProps?.queryResult.hasNextPage).toBe(false);

        await options.queryFn({ pageParam: '', signal: new AbortController().signal });
        expect(getLensWorldCupPosts).toHaveBeenCalledWith(expect.objectContaining({ size: 10 }), {
            withSession: false,
        });

        vi.clearAllMocks();
        state.refresh = { isPersonalized: true, isRefreshing: false };
        renderToStaticMarkup(
            createElement(WorldCupTimeline, { initialFeedSeed: { data: initialData, status: 'complete' } }),
        );
        await getQueryOptions().queryFn({ pageParam: 'personalized-cursor', signal: new AbortController().signal });
        expect(getLensWorldCupPosts).toHaveBeenCalledWith(expect.objectContaining({ size: 10 }), {
            withSession: true,
        });
    });
});
