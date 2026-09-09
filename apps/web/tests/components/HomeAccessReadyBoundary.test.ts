// @vitest-environment jsdom

import { AsyncStatus } from '@dimensiondev/enums';
import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { createTestIdComponent } from '@tests/fixtures/components.js';

const state = vi.hoisted(() => ({
    hydrated: false,
    session: null as null | { profileId: string },
    status: undefined as unknown as AsyncStatus,
}));

vi.mock('#/components/FollowingFeedSkeleton.js', () => ({ FollowingFeedSkeleton: createTestIdComponent('skeleton') }));
vi.mock('#/components/HomeSessionRecovery.js', () => ({
    HomeSessionRecovery: () => createElement('div', { 'data-testid': 'recovery' }),
}));
vi.mock('#/hooks/usePersistHydrated.js', () => ({ usePersistHydrated: () => state.hydrated }));
vi.mock('#/store/useProfileStore/useFireflyProfileStore.js', () => ({
    useFireflyProfileStore: {
        use: { currentProfileSession: () => state.session, status: () => state.status },
    },
}));

import { HomeAccessReadyBoundary } from '#/components/HomeAccessReadyBoundary.js';

describe('HomeAccessReadyBoundary', () => {
    beforeEach(() => {
        state.hydrated = false;
        state.session = null;
        state.status = AsyncStatus.Pending;
    });
    afterEach(cleanup);

    test('does not mount private or personalized children while Firefly restore is pending', () => {
        const view = render(
            createElement(HomeAccessReadyBoundary, null, createElement('div', { 'data-testid': 'private-feed' })),
        );

        expect(view.queryByTestId('skeleton')).not.toBeNull();
        expect(view.queryByTestId('private-feed')).toBeNull();
    });

    test('uses recovery instead of mounting children for a forged hint without a real session', () => {
        state.hydrated = true;
        state.status = AsyncStatus.Idle;
        const view = render(
            createElement(HomeAccessReadyBoundary, null, createElement('div', { 'data-testid': 'private-feed' })),
        );

        expect(view.queryByTestId('recovery')).not.toBeNull();
        expect(view.queryByTestId('private-feed')).toBeNull();
    });

    test('mounts children only after a validated Firefly session is ready', () => {
        state.hydrated = true;
        state.status = AsyncStatus.Idle;
        state.session = { profileId: 'account-a' };
        const view = render(
            createElement(HomeAccessReadyBoundary, null, createElement('div', { 'data-testid': 'private-feed' })),
        );

        expect(view.queryByTestId('private-feed')).not.toBeNull();
    });
});
