// @vitest-environment jsdom

import { AsyncStatus } from '@dimensiondev/enums';
import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';

const { sessionState, hydratedState } = vi.hoisted(() => ({
    sessionState: {
        currentProfileSession: null as { profileId: string } | null,
        status: 'idle' as string,
    },
    hydratedState: { value: false },
}));

vi.mock('#/hooks/usePersistHydrated.js', () => ({
    usePersistHydrated: () => hydratedState.value,
}));

vi.mock('#/store/useProfileStore/useFireflyProfileStore.js', () => ({
    useFireflyProfileStore: {
        use: {
            currentProfileSession: () => sessionState.currentProfileSession,
            status: () => sessionState.status,
        },
    },
}));

afterEach(() => {
    sessionState.currentProfileSession = null;
    sessionState.status = AsyncStatus.Idle;
    hydratedState.value = false;
});

describe('useIsLoginFirefly', () => {
    test('reports logged-out during hydration even with a persisted session', () => {
        sessionState.currentProfileSession = { profileId: '10174' };
        sessionState.status = AsyncStatus.Idle;
        hydratedState.value = false;

        expect(renderHook(() => useIsLoginFirefly()).result.current).toBe(false);
    });

    test('reads the session on the first render of a post-hydration mount', () => {
        sessionState.currentProfileSession = { profileId: '10174' };
        sessionState.status = AsyncStatus.Idle;
        hydratedState.value = true;

        expect(renderHook(() => useIsLoginFirefly()).result.current).toBe(true);
    });

    test('stays logged-in while an account connect or switch is in flight', () => {
        // resumeFireflySession holds status Pending across getAllConnections; the hook must
        // not report logged-out mid-flow (settings/wallet swap, FireflyWallet unmount).
        sessionState.currentProfileSession = { profileId: '10174' };
        sessionState.status = AsyncStatus.Pending;
        hydratedState.value = true;

        expect(renderHook(() => useIsLoginFirefly()).result.current).toBe(true);
    });

    test('reports logged-out after hydration without a session', () => {
        hydratedState.value = true;

        expect(renderHook(() => useIsLoginFirefly()).result.current).toBe(false);
    });
});
