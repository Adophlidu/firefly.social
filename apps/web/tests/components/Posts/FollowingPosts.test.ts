// @vitest-environment jsdom

import { AsyncStatus, Source, type SocialDiscoverSource } from '@dimensiondev/enums';
import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { NullComponent } from '@tests/fixtures/components.js';

import { HOME_PERSONALIZED_FEED_TIMEOUT_MS } from '#/constants/homeFeed.js';

const { discoverPostsById, fallbacks, state, stores, useMultiInfiniteQueryPageable } = vi.hoisted(() => {
    const store = (key: string, source: string) => ({
        key,
        use: {
            currentProfileSession: () => state.sessions[source],
            status: () => state.statuses[source],
        },
    });
    const state = {
        availableSources: [] as SocialDiscoverSource[],
        hydration: { farcaster: false, lens: false, bsky: false, twitter: false, firefly: false } as Record<
            string,
            boolean
        >,
        profiles: {} as Record<string, null | { profileId: string }>,
        requestedSources: [] as SocialDiscoverSource[],
        sessions: {} as Record<string, null | { profileId: string }>,
        statuses: {} as Record<string, AsyncStatus>,
    };
    return {
        discoverPostsById: vi.fn(async () => ({ data: [] })),
        fallbacks: { emptyGuide: vi.fn(() => null), noResults: vi.fn(() => null), notLogin: vi.fn(() => null) },
        state,
        stores: {
            bsky: store('bsky', 'Bsky'),
            farcaster: store('farcaster', 'Farcaster'),
            firefly: store('firefly', 'Firefly'),
            lens: store('lens', 'Lens'),
            twitter: store('twitter', 'Twitter'),
        },
        useMultiInfiniteQueryPageable: vi.fn(() => ({ data: [] })),
    };
});

vi.mock('@dimensiondev/hooks/useMultiInfiniteQueryPageable', () => ({ useMultiInfiniteQueryPageable }));
vi.mock('#/components/FollowingEmptyGuide/FollowingEmptyGuide.js', () => ({
    FollowingEmptyGuide: fallbacks.emptyGuide,
}));
vi.mock('#/components/FollowingFeedSkeleton.js', () => ({ FollowingFeedSkeleton: NullComponent }));
vi.mock('#/components/ListInPage.js', () => ({ ListInPage: NullComponent }));
vi.mock('#/components/NotLoginFallback.js', () => ({ NotLoginFallback: fallbacks.notLogin }));
vi.mock('@dimensiondev/ui/NoResultsFallback', () => ({ NoResultsFallback: fallbacks.noResults }));
vi.mock('#/components/VirtualList/getPostItemContent.js', () => ({ getPostItemContent: vi.fn() }));
vi.mock('#/helpers/getProfileState.js', () => ({
    getProfileState: (source: string) => ({
        currentProfile: state.profiles[source],
        currentProfileSession: state.sessions[source],
    }),
}));
vi.mock('#/helpers/resolveSocialMediaProvider.js', () => ({
    resolveSocialMediaProvider: () => ({ discoverPostsById }),
}));
vi.mock('#/hooks/useCurrentProfile.js', () => ({ useCurrentProfilesAll: () => state.profiles }));
vi.mock('#/hooks/useHomeFeedParams.js', () => ({
    useHomePostSourceParams: () => ({ sources: state.requestedSources }),
}));
vi.mock('#/hooks/usePostNewItems.js', () => ({ usePostNewItems: () => ({ count: 0, onShow: vi.fn() }) }));
vi.mock('#/hooks/usePersistHydrated.js', () => ({
    usePersistHydrated: (store: { key: string }) => state.hydration[store.key],
}));
vi.mock('#/hooks/useSocialDiscoverSourcesWithWhitelist.js', () => ({
    useSocialDiscoverSourcesWithWhitelist: () => state.availableSources,
}));
vi.mock('#/store/useProfileStore/useBskyProfileStore.js', () => ({ useBskyProfileStore: stores.bsky }));
vi.mock('#/store/useProfileStore/useFarcasterProfileStore.js', () => ({
    useFarcasterProfileStore: stores.farcaster,
}));
vi.mock('#/store/useProfileStore/useFireflyProfileStore.js', () => ({ useFireflyProfileStore: stores.firefly }));
vi.mock('#/store/useProfileStore/useLensProfileStore.js', () => ({ useLensProfileStore: stores.lens }));
vi.mock('#/store/useProfileStore/useTwitterProfileStore.js', () => ({ useTwitterProfileStore: stores.twitter }));

import { FollowingPosts } from '#/components/Posts/FollowingPosts.js';

describe('FollowingPosts', () => {
    beforeEach(() => {
        state.availableSources = [Source.Farcaster, Source.Lens, Source.Bsky];
        state.requestedSources = [Source.Lens];
        state.hydration = { farcaster: false, lens: true, bsky: false, twitter: false, firefly: false };
        state.profiles = {
            [Source.Farcaster]: null,
            [Source.Lens]: { profileId: 'lens-profile' },
            [Source.Bsky]: null,
            [Source.Twitter]: null,
        };
        state.sessions = {
            [Source.Farcaster]: null,
            [Source.Lens]: { profileId: 'lens-profile' },
            [Source.Bsky]: null,
            [Source.Twitter]: null,
            [Source.Firefly]: null,
        };
        state.statuses = {
            [Source.Farcaster]: AsyncStatus.Idle,
            [Source.Lens]: AsyncStatus.Idle,
            [Source.Bsky]: AsyncStatus.Idle,
            [Source.Twitter]: AsyncStatus.Idle,
            [Source.Firefly]: AsyncStatus.Idle,
        };
        discoverPostsById.mockClear();
        useMultiInfiniteQueryPageable.mockClear();
        fallbacks.notLogin.mockClear();
        fallbacks.noResults.mockClear();
        fallbacks.emptyGuide.mockClear();
    });

    afterEach(cleanup);

    test('creates only the URL-selected source query without waiting for unrelated stores', async () => {
        render(createElement(FollowingPosts));

        const calls = useMultiInfiniteQueryPageable.mock.calls as unknown as Array<
            [unknown[], Array<{ key: string; timeout: number; queryFn: (options: { signal: AbortSignal }) => unknown }>]
        >;
        const [queryKey, queries] = calls[0]!;
        expect(queries).toHaveLength(1);
        expect(queries[0]).toMatchObject({ key: Source.Lens, timeout: HOME_PERSONALIZED_FEED_TIMEOUT_MS });
        expect(JSON.stringify(queryKey)).not.toContain('lens-profile');

        const signal = new AbortController().signal;
        await queries[0]!.queryFn({ signal });
        expect(discoverPostsById).toHaveBeenCalledWith('lens-profile', undefined, signal);
    });

    test('keeps the short Lens drop deadline only when another source can fill the feed', async () => {
        state.requestedSources = [Source.Lens, Source.Bsky];
        state.hydration.bsky = true;
        state.profiles[Source.Bsky] = { profileId: 'bsky-profile' };
        state.sessions[Source.Bsky] = { profileId: 'bsky-profile' };
        render(createElement(FollowingPosts));

        const calls = useMultiInfiniteQueryPageable.mock.calls as unknown as Array<
            [unknown[], Array<{ key: string; timeout: number }>]
        >;
        const queries = calls[0]![1]!;
        expect(queries).toHaveLength(2);
        expect(queries.find((query) => query.key === Source.Lens)).toMatchObject({ timeout: 3_000 });
        expect(queries.find((query) => query.key === Source.Bsky)).toMatchObject({
            timeout: HOME_PERSONALIZED_FEED_TIMEOUT_MS,
        });
    });

    test('does not mount the query subtree when the selected account has no session', () => {
        state.sessions[Source.Lens] = null;
        render(createElement(FollowingPosts));

        expect(useMultiInfiniteQueryPageable).not.toHaveBeenCalled();
        expect(discoverPostsById).not.toHaveBeenCalled();
    });

    test('waits for the Firefly store when Twitter is selected', () => {
        state.availableSources = [Source.Twitter];
        state.requestedSources = [Source.Twitter];
        state.hydration.twitter = true;
        state.sessions[Source.Twitter] = { profileId: 'twitter-profile' };
        state.profiles[Source.Twitter] = { profileId: 'twitter-profile' };
        render(createElement(FollowingPosts));

        expect(useMultiInfiniteQueryPageable).not.toHaveBeenCalled();
    });

    test('does not mount a private query while a selected account is switching', () => {
        state.statuses[Source.Lens] = AsyncStatus.Pending;
        render(createElement(FollowingPosts));

        expect(useMultiInfiniteQueryPageable).not.toHaveBeenCalled();
        expect(discoverPostsById).not.toHaveBeenCalled();
    });

    test('does not wait for Firefly when unavailable Twitter was requested', () => {
        state.availableSources = [Source.Lens];
        state.requestedSources = [Source.Twitter];
        state.hydration.twitter = true;
        state.statuses[Source.Firefly] = AsyncStatus.Pending;
        render(createElement(FollowingPosts));

        expect(useMultiInfiniteQueryPageable).not.toHaveBeenCalled();
    });

    test('shows the empty-state guide, not the sign-in prompt, for a signed-in X-only account', () => {
        // X is whitelist-gated in Following, so an X-only visitor is signed in
        // yet has no source feeding this timeline.
        state.availableSources = [Source.Farcaster, Source.Lens, Source.Bsky];
        state.requestedSources = [Source.Farcaster, Source.Lens, Source.Bsky];
        state.hydration = { farcaster: true, lens: true, bsky: true, twitter: true, firefly: true };
        state.sessions[Source.Lens] = null;
        state.profiles[Source.Lens] = null;
        state.sessions[Source.Twitter] = { profileId: 'twitter-profile' };
        state.profiles[Source.Twitter] = { profileId: 'twitter-profile' };
        state.sessions[Source.Firefly] = { profileId: 'firefly-profile' };

        render(createElement(FollowingPosts));

        expect(useMultiInfiniteQueryPageable).not.toHaveBeenCalled();
        expect(fallbacks.notLogin).not.toHaveBeenCalled();
        expect(fallbacks.emptyGuide).toHaveBeenCalled();
    });

    test('shows the sign-in prompt when there is no session at all', () => {
        state.availableSources = [Source.Farcaster, Source.Lens, Source.Bsky];
        state.requestedSources = [Source.Farcaster, Source.Lens, Source.Bsky];
        state.hydration = { farcaster: true, lens: true, bsky: true, twitter: true, firefly: true };
        state.sessions = {
            [Source.Farcaster]: null,
            [Source.Lens]: null,
            [Source.Bsky]: null,
            [Source.Twitter]: null,
            [Source.Firefly]: null,
        };
        state.profiles = {
            [Source.Farcaster]: null,
            [Source.Lens]: null,
            [Source.Bsky]: null,
            [Source.Twitter]: null,
        };

        render(createElement(FollowingPosts));

        expect(fallbacks.notLogin).toHaveBeenCalled();
        expect(fallbacks.noResults).not.toHaveBeenCalled();
        expect(fallbacks.emptyGuide).not.toHaveBeenCalled();
    });
});
