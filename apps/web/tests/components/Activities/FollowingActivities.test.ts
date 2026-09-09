// @vitest-environment jsdom

import { ActivitiesPlatform, AsyncStatus, Source } from '@dimensiondev/enums';
import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { NullComponent } from '@tests/fixtures/components.js';

const { getFollowingActivities, state, useMultiInfiniteQueryPageable } = vi.hoisted(() => ({
    getFollowingActivities: vi.fn(async () => ({ data: [] })),
    state: {
        activePlatforms: [] as ActivitiesPlatform[],
        hydrated: false,
        selectedPlatforms: [] as ActivitiesPlatform[],
        session: null as null | { profileId: string },
        status: 'idle' as AsyncStatus,
    },
    useMultiInfiniteQueryPageable: vi.fn(() => ({ data: [] })),
}));

vi.mock('@dimensiondev/hooks/useMultiInfiniteQueryPageable', () => ({ useMultiInfiniteQueryPageable }));
vi.mock('#/components/Activities/getActivities.js', () => ({ getFollowingActivities }));
vi.mock('#/components/Activities/getActivitiesItemContent.js', () => ({ getActivitiesItemContent: vi.fn() }));
vi.mock('#/components/FollowingFeedSkeleton.js', () => ({ FollowingFeedSkeleton: NullComponent }));
vi.mock('#/components/ListInPage.js', () => ({ ListInPage: NullComponent }));
vi.mock('#/components/NotLoginFallback.js', () => ({ NotLoginFallback: NullComponent }));
vi.mock('#/hooks/useHomeFeedParams.js', () => ({
    useHomeActivityPlatformParams: () => ({
        activePlatforms: state.activePlatforms,
        selectedPlatforms: state.selectedPlatforms,
    }),
}));
vi.mock('#/hooks/usePersistHydrated.js', () => ({ usePersistHydrated: () => state.hydrated }));
vi.mock('#/store/useProfileStore/useFireflyProfileStore.js', () => ({
    useFireflyProfileStore: {
        use: { currentProfileSession: () => state.session, status: () => state.status },
    },
}));

import { FollowingActivities } from '#/components/Activities/FollowingActivities.js';
import { HOME_PERSONALIZED_FEED_TIMEOUT_MS } from '#/constants/homeFeed.js';

describe('FollowingActivities', () => {
    beforeEach(() => {
        state.hydrated = false;
        state.session = null;
        state.status = AsyncStatus.Idle;
        state.activePlatforms = [ActivitiesPlatform.Snapshot, ActivitiesPlatform.Paragraph];
        state.selectedPlatforms = [];
        useMultiInfiniteQueryPageable.mockClear();
        getFollowingActivities.mockClear();
    });

    afterEach(cleanup);

    test('does not mount a private query before hydration or without a session', () => {
        const view = render(createElement(FollowingActivities));
        expect(useMultiInfiniteQueryPageable).not.toHaveBeenCalled();

        state.hydrated = true;
        view.rerender(createElement(FollowingActivities));
        expect(useMultiInfiniteQueryPageable).not.toHaveBeenCalled();
    });

    test('preserves no-parameter unfiltered semantics and uses the private deadline', async () => {
        state.hydrated = true;
        state.session = { profileId: 'private-id' };
        render(createElement(FollowingActivities));

        const [unfilteredKey, queries] = useMultiInfiniteQueryPageable.mock.calls[0] as unknown as [
            unknown[],
            Array<{
                timeout: number;
                queryFn: (options: { pageParam?: string; signal?: AbortSignal }) => Promise<unknown>;
            }>,
        ];
        const signal = new AbortController().signal;
        await queries[0]?.queryFn({ signal });

        expect(queries.map(({ timeout }) => timeout)).toEqual([
            HOME_PERSONALIZED_FEED_TIMEOUT_MS,
            HOME_PERSONALIZED_FEED_TIMEOUT_MS,
        ]);
        expect(getFollowingActivities).toHaveBeenCalledWith(Source.Article, undefined, undefined, { signal });

        cleanup();
        useMultiInfiniteQueryPageable.mockClear();
        state.selectedPlatforms = [...state.activePlatforms];
        render(createElement(FollowingActivities));
        const [explicitKey, explicitQueries] = useMultiInfiniteQueryPageable.mock.calls[0] as unknown as [
            unknown[],
            Array<{ queryFn: (options: { signal?: AbortSignal }) => Promise<unknown> }>,
        ];
        await explicitQueries[0]?.queryFn({ signal });

        expect(explicitKey).not.toEqual(unfilteredKey);
        expect(getFollowingActivities).toHaveBeenLastCalledWith(Source.Article, state.activePlatforms, undefined, {
            signal,
        });
    });

    test('keeps the private query unmounted while the Firefly account is switching', () => {
        state.hydrated = true;
        state.session = { profileId: 'old-private-id' };
        state.status = AsyncStatus.Pending;
        render(createElement(FollowingActivities));

        expect(useMultiInfiniteQueryPageable).not.toHaveBeenCalled();
        expect(getFollowingActivities).not.toHaveBeenCalled();
    });
});
