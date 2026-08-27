// @vitest-environment jsdom

import { AsyncStatus, PostType, type SocialDiscoverSource, Source } from '@dimensiondev/enums';
import { createIndicator, createNextIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import type { DiscoverFeedInitialData } from '#/helpers/buildDiscoverFeedInitialData.js';
import type { Post } from '#/providers/types/SocialMedia.js';

const { providerCalls, queryClient, state } = vi.hoisted(() => ({
    providerCalls: {
        Bsky: vi.fn(),
        Farcaster: vi.fn(),
        Lens: vi.fn(),
    } as Record<string, ReturnType<typeof vi.fn>>,
    queryClient: {
        cancelQueries: vi.fn(() => Promise.resolve()),
        fetchQuery: vi.fn(),
        setQueryData: vi.fn(),
    },
    state: {
        fireflySession: null as null | { profileId: string },
        hydration: {
            Bsky: true,
            Farcaster: true,
            Firefly: true,
            Lens: true,
        } as Record<string, boolean>,
        mounted: false,
        profiles: {} as Record<string, { profileId: string } | null>,
        statuses: {
            Bsky: 'idle',
            Farcaster: 'idle',
            Firefly: 'idle',
            Lens: 'idle',
        } as Record<string, AsyncStatus>,
    },
}));

vi.mock('@dimensiondev/hooks/useMounted', () => ({ useMounted: () => state.mounted }));
vi.mock('@tanstack/react-query', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@tanstack/react-query')>()),
    useQueryClient: () => queryClient,
}));
vi.mock('#/helpers/resolveSocialMediaProvider.js', () => ({
    resolveSocialMediaProvider: (source: string) => ({ discoverPosts: providerCalls[source] }),
}));
vi.mock('#/hooks/useCurrentProfile.js', () => ({ useCurrentProfilesAll: () => state.profiles }));
vi.mock('#/hooks/usePersistHydrated.js', () => ({
    usePersistHydrated: (store: { key: string }) => state.hydration[store.key],
}));
vi.mock('#/store/useGlobalStore.js', () => ({
    useGlobalState: { use: { asyncStatus: () => ({ Bsky: 'idle', Farcaster: 'idle', Lens: 'idle' }) } },
}));
vi.mock('#/store/useProfileStore/useBskyProfileStore.js', () => ({
    useBskyProfileStore: { key: Source.Bsky, use: { status: () => state.statuses[Source.Bsky] } },
}));
vi.mock('#/store/useProfileStore/useFarcasterProfileStore.js', () => ({
    useFarcasterProfileStore: { key: Source.Farcaster, use: { status: () => state.statuses[Source.Farcaster] } },
}));
vi.mock('#/store/useProfileStore/useFireflyProfileStore.js', () => ({
    useFireflyProfileStore: {
        key: Source.Firefly,
        use: {
            currentProfileSession: () => state.fireflySession,
            status: () => state.statuses[Source.Firefly],
        },
    },
}));
vi.mock('#/store/useProfileStore/useLensProfileStore.js', () => ({
    useLensProfileStore: { key: Source.Lens, use: { status: () => state.statuses[Source.Lens] } },
}));

import { useDiscoverPostViewerState, useRefreshDiscoverPostSources } from '#/hooks/useRefreshDiscoverPostSources.js';

function createPost(postId: string, source: Source.Farcaster | Source.Lens, timestamp: number): Post {
    return { postId, source, timestamp, type: PostType.Post } as Post;
}

afterEach(cleanup);

describe('useDiscoverPostViewerState', () => {
    beforeEach(() => {
        state.fireflySession = null;
        state.hydration = {
            [Source.Bsky]: true,
            [Source.Farcaster]: true,
            [Source.Firefly]: true,
            [Source.Lens]: true,
        };
        state.mounted = false;
        state.profiles = { [Source.Farcaster]: { profileId: 'viewer-fid' } };
        state.statuses = {
            [Source.Bsky]: AsyncStatus.Idle,
            [Source.Farcaster]: AsyncStatus.Idle,
            [Source.Firefly]: AsyncStatus.Idle,
            [Source.Lens]: AsyncStatus.Idle,
        };
    });

    test('keeps the hydration identity anonymous until the client mounts', () => {
        const sources: SocialDiscoverSource[] = [Source.Farcaster, Source.Lens];
        const { result, rerender } = renderHook(() => useDiscoverPostViewerState(sources));

        expect(result.current.identityKey).toBe('Farcaster:anonymous|Lens:anonymous');
        expect(result.current.refreshSources).toEqual([]);

        state.mounted = true;
        rerender();

        expect(result.current.identityKey).toBe('Farcaster:anonymous|Lens:anonymous');
        expect(result.current.refreshSources).toEqual([]);

        state.fireflySession = { profileId: 'firefly-account' };
        rerender();

        expect(result.current.identityKey).toMatch(/^Farcaster:scope-\d+:scope-\d+\|Lens:anonymous$/);
        expect(result.current.identityKey).not.toContain('viewer-fid');
        expect(result.current.identityKey).not.toContain('firefly-account');
        expect(result.current.refreshSources).toEqual([Source.Farcaster]);

        const firstViewerIdentity = result.current.identityKey;
        state.profiles = { [Source.Farcaster]: { profileId: 'another-viewer-fid' } };
        rerender();

        expect(result.current.identityKey).not.toBe(firstViewerIdentity);
        expect(result.current.identityKey).not.toContain('another-viewer-fid');
    });

    test('returns to the anonymous seed identity during a Firefly account transition', () => {
        state.mounted = true;
        state.fireflySession = { profileId: 'firefly-account' };
        const sources: SocialDiscoverSource[] = [Source.Farcaster];
        const { result, rerender } = renderHook(() => useDiscoverPostViewerState(sources));
        expect(result.current.refreshSources).toEqual([Source.Farcaster]);

        state.statuses[Source.Firefly] = AsyncStatus.Pending;
        rerender();

        expect(result.current.identityKey).toBe('Farcaster:anonymous');
        expect(result.current.refreshSources).toEqual([]);
    });

    test('waits for Firefly persistence before refreshing Farcaster viewer state', () => {
        state.mounted = true;
        state.fireflySession = { profileId: 'firefly-account' };
        state.hydration[Source.Firefly] = false;
        const sources: SocialDiscoverSource[] = [Source.Farcaster];
        const { result, rerender } = renderHook(() => useDiscoverPostViewerState(sources));

        expect(result.current.identityKey).toBe('Farcaster:anonymous');
        expect(result.current.refreshSources).toEqual([]);

        state.hydration[Source.Firefly] = true;
        rerender();

        expect(result.current.identityKey).toMatch(/^Farcaster:scope-\d+:scope-\d+$/);
        expect(result.current.refreshSources).toEqual([Source.Farcaster]);
    });

    test('keeps Lens anonymous until the route Firefly session is validated', () => {
        state.mounted = true;
        state.profiles = { [Source.Lens]: { profileId: 'lens-viewer' } };
        const sources: SocialDiscoverSource[] = [Source.Lens];
        const { result, rerender } = renderHook(() => useDiscoverPostViewerState(sources));

        expect(result.current.identityKey).toBe('Lens:anonymous');
        expect(result.current.refreshSources).toEqual([]);

        state.fireflySession = { profileId: 'firefly-account' };
        rerender();

        expect(result.current.identityKey).toMatch(/^Lens:scope-\d+$/);
        expect(result.current.refreshSources).toEqual([Source.Lens]);
    });
});

describe('useRefreshDiscoverPostSources', () => {
    const feedQueryKey = ['posts', Source.Posts, 'discover', 'Farcaster:Lens', 'viewer'];
    const sources: SocialDiscoverSource[] = [Source.Farcaster, Source.Lens];
    let updatedFeed: DiscoverFeedInitialData | undefined;

    beforeEach(() => {
        queryClient.cancelQueries.mockReset();
        queryClient.cancelQueries.mockResolvedValue(undefined);
        queryClient.fetchQuery.mockReset();
        queryClient.setQueryData.mockReset();
        for (const providerCall of Object.values(providerCalls)) providerCall.mockReset();
        updatedFeed = undefined;
        const firstIndicator = createIndicator(undefined, 'initial', 10);
        const firstPage = createPageable(
            [createPost('old-farcaster', Source.Farcaster, 1), createPost('lens', Source.Lens, 50)],
            firstIndicator,
            createNextIndicator(
                firstIndicator,
                JSON.stringify({
                    [Source.Farcaster]: createNextIndicator(firstIndicator, 'old-farcaster-cursor'),
                    [Source.Lens]: createNextIndicator(firstIndicator, 'lens-cursor'),
                }),
            ),
        );
        const initialFeed = {
            pageParams: ['initial', 'anonymous-next-page'],
            pages: [
                firstPage,
                createPageable(
                    [createPost('anonymous-next-page', Source.Farcaster, 0)],
                    createIndicator(undefined, 'anonymous-next-page', 10),
                ),
            ],
        } as DiscoverFeedInitialData;

        queryClient.fetchQuery.mockImplementation(
            async (options: { queryFn: (context: { signal: AbortSignal }) => Promise<unknown> }) => {
                return options.queryFn({ signal: new AbortController().signal });
            },
        );
        queryClient.setQueryData.mockImplementation(
            (_queryKey: unknown, update: (value: DiscoverFeedInitialData) => DiscoverFeedInitialData) => {
                updatedFeed = update(initialFeed);
            },
        );
        providerCalls[Source.Farcaster].mockResolvedValue(
            createPageable(
                [
                    createPost('new-farcaster', Source.Farcaster, 100),
                    createPost('new-farcaster', Source.Farcaster, 100),
                ],
                createIndicator(undefined, '', 10),
                createNextIndicator(undefined, 'new-farcaster-cursor', 10),
            ),
        );
    });

    test('refreshes only the ready logged-in source and replaces its page and cursor', async () => {
        const { result, unmount } = renderHook(() =>
            useRefreshDiscoverPostSources({
                feedQueryKey,
                sources,
                viewerState: {
                    fireflyProfileId: 'firefly-account',
                    identityKey: 'Farcaster:viewer-fid|Lens:anonymous',
                    profileIds: { [Source.Farcaster]: 'viewer-fid' },
                    refreshSources: [Source.Farcaster],
                },
            }),
        );

        expect(result.current.isRefreshing).toBe(true);
        await waitFor(() => expect(providerCalls[Source.Farcaster]).toHaveBeenCalledOnce());
        expect(providerCalls[Source.Lens]).not.toHaveBeenCalled();
        expect(providerCalls[Source.Farcaster]).toHaveBeenCalledWith(
            expect.objectContaining({ id: '', size: 10 }),
            expect.any(AbortSignal),
            { withSession: true },
        );
        await waitFor(() => expect(updatedFeed).toBeDefined());
        expect(updatedFeed?.pages).toHaveLength(1);
        expect(updatedFeed?.pageParams).toEqual(['initial']);
        expect(updatedFeed?.pages[0]?.data.map((post) => post.postId)).toEqual(['new-farcaster', 'lens']);
        const nextIndicators = JSON.parse(updatedFeed?.pages[0]?.nextIndicator?.id ?? '{}') as Record<
            string,
            { id: string }
        >;
        expect(nextIndicators[Source.Farcaster]?.id).toBe('new-farcaster-cursor');
        expect(nextIndicators[Source.Lens]?.id).toBe('lens-cursor');
        await waitFor(() => expect(result.current.isRefreshing).toBe(false));
        expect(result.current.refreshedSources).toEqual([Source.Farcaster]);

        unmount();
        expect(queryClient.cancelQueries).toHaveBeenCalledWith({
            exact: true,
            queryKey: [
                'posts',
                Source.Posts,
                'discover-viewer',
                'Farcaster|Lens',
                Source.Farcaster,
                expect.stringMatching(/^scope-\d+$/),
                expect.stringMatching(/^scope-\d+$/),
            ],
        });
        expect(queryClient.cancelQueries).not.toHaveBeenCalledWith(
            expect.objectContaining({ queryKey: expect.arrayContaining(['viewer-fid']) }),
        );
    });

    test('does not issue a personalized request for anonymous sources', () => {
        const { result } = renderHook(() =>
            useRefreshDiscoverPostSources({
                feedQueryKey,
                sources,
                viewerState: {
                    identityKey: 'Farcaster:anonymous|Lens:anonymous',
                    profileIds: {},
                    refreshSources: [],
                },
            }),
        );

        expect(queryClient.fetchQuery).not.toHaveBeenCalled();
        expect(result.current).toEqual({ isRefreshing: false, refreshedSources: [] });
    });

    test('keeps pagination blocked while a personalized source refresh is pending', async () => {
        let finishRefresh!: (value: unknown) => void;
        queryClient.fetchQuery.mockReturnValueOnce(
            new Promise((resolve) => {
                finishRefresh = resolve;
            }),
        );
        const { result } = renderHook(() =>
            useRefreshDiscoverPostSources({
                feedQueryKey,
                sources,
                viewerState: {
                    identityKey: 'Farcaster:viewer-fid|Lens:anonymous',
                    profileIds: { [Source.Farcaster]: 'viewer-fid' },
                    refreshSources: [Source.Farcaster],
                },
            }),
        );

        expect(result.current.isRefreshing).toBe(true);
        finishRefresh(
            createPageable(
                [createPost('personalized', Source.Farcaster, 100)],
                createIndicator(undefined, '', 10),
                createNextIndicator(undefined, 'personalized-cursor', 10),
            ),
        );
        await waitFor(() => expect(result.current.isRefreshing).toBe(false));
        expect(result.current.refreshedSources).toEqual([Source.Farcaster]);
    });

    test('keeps a failed viewer source anonymous so its original cursor is never used with auth', async () => {
        providerCalls[Source.Farcaster].mockRejectedValueOnce(new Error('viewer refresh unavailable'));
        const { result } = renderHook(() =>
            useRefreshDiscoverPostSources({
                feedQueryKey,
                sources,
                viewerState: {
                    fireflyProfileId: 'firefly-account',
                    identityKey: 'Farcaster:viewer-fid|Lens:anonymous',
                    profileIds: { [Source.Farcaster]: 'viewer-fid' },
                    refreshSources: [Source.Farcaster],
                },
            }),
        );

        await waitFor(() => expect(result.current.isRefreshing).toBe(false));
        expect(result.current.refreshedSources).toEqual([]);
    });
});
