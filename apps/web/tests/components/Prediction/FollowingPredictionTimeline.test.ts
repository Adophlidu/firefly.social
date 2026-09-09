// @vitest-environment jsdom

import { AsyncStatus } from '@dimensiondev/enums';
import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { NullComponent } from '@tests/fixtures/components.js';

const { state, useSuspenseInfiniteQuery, withDeadline } = vi.hoisted(() => ({
    state: {
        hydrated: false,
        session: null as null | { profileId: string },
        status: 'idle' as AsyncStatus,
    },
    useSuspenseInfiniteQuery: vi.fn(() => ({ isFetching: false, isFetchingNextPage: false })),
    withDeadline: vi.fn(),
}));

vi.mock('@dimensiondev/ui/Loading', () => ({ Loading: () => null }));
vi.mock('@tanstack/react-query', () => ({ useSuspenseInfiniteQuery }));
vi.mock('#/components/FollowingFeedSkeleton.js', () => ({ FollowingFeedSkeleton: NullComponent }));
vi.mock('#/components/ListInPage.js', () => ({ ListInPage: NullComponent }));
vi.mock('#/components/NotLoginFallback.js', () => ({ NotLoginFallback: NullComponent }));
vi.mock('#/components/Prediction/PredictionActivityItem.js', () => ({ PredictionActivityItem: () => null }));
vi.mock('#/helpers/withDeadline.js', () => ({ withDeadline }));
vi.mock('#/hooks/useLocale.js', () => ({ useLocale: () => 'en' }));
vi.mock('#/hooks/usePersistHydrated.js', () => ({ usePersistHydrated: () => state.hydrated }));
vi.mock('#/providers/firefly/prediction/getFollowingPredictionList.js', () => ({
    getFollowingPredictionList: vi.fn(),
}));
vi.mock('#/providers/telemetry/capturePolymarketEvent.js', () => ({
    captureFollowingPredictionsClick: vi.fn(),
}));
vi.mock('#/store/useProfileStore/useFireflyProfileStore.js', () => ({
    useFireflyProfileStore: {
        use: { currentProfileSession: () => state.session, status: () => state.status },
    },
}));

import { FollowingPredictionTimeline } from '#/components/Prediction/FollowingPredictionTimeline.js';
import { HOME_PERSONALIZED_FEED_TIMEOUT_MS } from '#/constants/homeFeed.js';

describe('FollowingPredictionTimeline', () => {
    beforeEach(() => {
        state.hydrated = false;
        state.session = null;
        state.status = AsyncStatus.Idle;
        useSuspenseInfiniteQuery.mockClear();
        withDeadline.mockReset();
    });

    afterEach(cleanup);

    test('does not mount the private query until the Firefly session is ready', () => {
        const view = render(createElement(FollowingPredictionTimeline));
        expect(useSuspenseInfiniteQuery).not.toHaveBeenCalled();

        state.hydrated = true;
        view.rerender(createElement(FollowingPredictionTimeline));
        expect(useSuspenseInfiniteQuery).not.toHaveBeenCalled();

        state.session = { profileId: 'private-id' };
        view.rerender(createElement(FollowingPredictionTimeline));
        expect(useSuspenseInfiniteQuery).toHaveBeenCalledOnce();
    });

    test('surfaces a single-provider timeout to the route error boundary', async () => {
        state.hydrated = true;
        state.session = { profileId: 'private-id' };
        withDeadline.mockResolvedValue({ done: false });
        render(createElement(FollowingPredictionTimeline));

        const calls = useSuspenseInfiniteQuery.mock.calls as unknown as Array<
            [
                {
                    queryFn: (options: { pageParam: string; signal: AbortSignal }) => Promise<unknown>;
                },
            ]
        >;
        const options = calls[0]![0];
        const signal = new AbortController().signal;

        await expect(options.queryFn({ pageParam: '', signal })).rejects.toMatchObject({ name: 'TimeoutError' });
        expect(withDeadline).toHaveBeenCalledWith(expect.any(Function), HOME_PERSONALIZED_FEED_TIMEOUT_MS, signal);
    });

    test('keeps the private query unmounted while the Firefly account is switching', () => {
        state.hydrated = true;
        state.session = { profileId: 'old-private-id' };
        state.status = AsyncStatus.Pending;
        render(createElement(FollowingPredictionTimeline));

        expect(useSuspenseInfiniteQuery).not.toHaveBeenCalled();
        expect(withDeadline).not.toHaveBeenCalled();
    });
});
