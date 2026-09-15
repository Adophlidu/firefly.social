// @vitest-environment jsdom

import { AsyncStatus } from '@dimensiondev/enums';
import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { createTestIdComponent } from '@tests/fixtures/components.js';

const state = vi.hoisted(() => ({
    fireflyHydrated: false,
    fireflySession: null as null | { profileId: string },
    fireflyStatus: undefined as unknown as AsyncStatus,
    socialHydration: {
        bsky: false,
        farcaster: false,
        lens: false,
        twitter: false,
    },
    socialSessions: {
        bsky: null as null | { profileId: string },
        farcaster: null as null | { profileId: string },
        lens: null as null | { profileId: string },
        twitter: null as null | { profileId: string },
    },
}));

vi.mock('#/components/FollowingFeedSkeleton.js', () => ({ FollowingFeedSkeleton: createTestIdComponent('skeleton') }));
vi.mock('#/components/HomeSessionRecovery.js', () => ({
    HomeSessionRecovery: () => createElement('div', { 'data-testid': 'recovery' }),
}));
vi.mock('#/hooks/usePersistHydrated.js', () => ({
    usePersistHydrated: (store: { key: string }) => {
        if (store.key === 'firefly') return state.fireflyHydrated;
        return state.socialHydration[store.key as keyof typeof state.socialHydration];
    },
}));
vi.mock('#/store/useProfileStore/useFireflyProfileStore.js', () => ({
    useFireflyProfileStore: {
        key: 'firefly',
        use: {
            currentProfileSession: () => state.fireflySession,
            status: () => state.fireflyStatus,
        },
    },
}));
vi.mock('#/store/useProfileStore/useBskyProfileStore.js', () => ({
    useBskyProfileStore: {
        key: 'bsky',
        use: { currentProfileSession: () => state.socialSessions.bsky },
    },
}));
vi.mock('#/store/useProfileStore/useFarcasterProfileStore.js', () => ({
    useFarcasterProfileStore: {
        key: 'farcaster',
        use: { currentProfileSession: () => state.socialSessions.farcaster },
    },
}));
vi.mock('#/store/useProfileStore/useLensProfileStore.js', () => ({
    useLensProfileStore: {
        key: 'lens',
        use: { currentProfileSession: () => state.socialSessions.lens },
    },
}));
vi.mock('#/store/useProfileStore/useTwitterProfileStore.js', () => ({
    useTwitterProfileStore: {
        key: 'twitter',
        use: { currentProfileSession: () => state.socialSessions.twitter },
    },
}));

import { HomeAccessReadyBoundary } from '#/components/HomeAccessReadyBoundary.js';

describe('HomeAccessReadyBoundary', () => {
    beforeEach(() => {
        state.fireflyHydrated = false;
        state.fireflySession = null;
        state.fireflyStatus = AsyncStatus.Pending;
        state.socialHydration = { bsky: false, farcaster: false, lens: false, twitter: false };
        state.socialSessions = { bsky: null, farcaster: null, lens: null, twitter: null };
    });
    afterEach(cleanup);

    test('does not mount private or personalized children while Firefly restore is pending', () => {
        const view = render(
            createElement(HomeAccessReadyBoundary, null, createElement('div', { 'data-testid': 'private-feed' })),
        );

        expect(view.queryByTestId('skeleton')).not.toBeNull();
        expect(view.queryByTestId('private-feed')).toBeNull();
    });

    test('uses recovery instead of mounting children when no Firefly or social session exists', () => {
        state.fireflyHydrated = true;
        state.fireflyStatus = AsyncStatus.Idle;
        state.socialHydration = { bsky: true, farcaster: true, lens: true, twitter: true };
        const view = render(
            createElement(HomeAccessReadyBoundary, null, createElement('div', { 'data-testid': 'private-feed' })),
        );

        expect(view.queryByTestId('recovery')).not.toBeNull();
        expect(view.queryByTestId('private-feed')).toBeNull();
    });

    test('mounts children after a validated Firefly session is ready', () => {
        state.fireflyHydrated = true;
        state.fireflyStatus = AsyncStatus.Idle;
        state.fireflySession = { profileId: 'account-a' };
        const view = render(
            createElement(HomeAccessReadyBoundary, null, createElement('div', { 'data-testid': 'private-feed' })),
        );

        expect(view.queryByTestId('private-feed')).not.toBeNull();
    });

    test('waits for social store hydration when Firefly session is missing', () => {
        state.fireflyHydrated = true;
        state.fireflyStatus = AsyncStatus.Idle;
        state.socialHydration.twitter = false;
        state.socialSessions.twitter = { profileId: 'twitter-profile' };
        const view = render(
            createElement(HomeAccessReadyBoundary, null, createElement('div', { 'data-testid': 'private-feed' })),
        );

        expect(view.queryByTestId('skeleton')).not.toBeNull();
        expect(view.queryByTestId('private-feed')).toBeNull();
        expect(view.queryByTestId('recovery')).toBeNull();
    });

    test('mounts children for an X-only session without Firefly', () => {
        state.fireflyHydrated = true;
        state.fireflyStatus = AsyncStatus.Idle;
        state.socialHydration = { bsky: true, farcaster: true, lens: true, twitter: true };
        state.socialSessions.twitter = { profileId: 'twitter-profile' };
        const view = render(
            createElement(HomeAccessReadyBoundary, null, createElement('div', { 'data-testid': 'private-feed' })),
        );

        expect(view.queryByTestId('private-feed')).not.toBeNull();
        expect(view.queryByTestId('recovery')).toBeNull();
    });
});
