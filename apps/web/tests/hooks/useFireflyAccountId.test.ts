// @vitest-environment jsdom

import { AsyncStatus } from '@dimensiondev/enums';
import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { useFireflyAccountId } from '#/hooks/useFireflyAccountId.js';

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

describe('useFireflyAccountId', () => {
    test('is anonymous during hydration even with a resumed session', () => {
        sessionState.currentProfileSession = { profileId: '10174' };
        sessionState.status = AsyncStatus.Idle;
        hydratedState.value = false;

        expect(renderHook(() => useFireflyAccountId()).result.current).toBeUndefined();
    });

    test('reads the profile id on the first render of a post-hydration mount', () => {
        sessionState.currentProfileSession = { profileId: '10174' };
        sessionState.status = AsyncStatus.Idle;
        hydratedState.value = true;

        expect(renderHook(() => useFireflyAccountId()).result.current).toBe('10174');
    });

    test('stays anonymous while the store is still resuming the session', () => {
        sessionState.currentProfileSession = { profileId: '10174' };
        sessionState.status = AsyncStatus.Pending;
        hydratedState.value = true;

        expect(renderHook(() => useFireflyAccountId()).result.current).toBeUndefined();
    });

    test('is anonymous without a session after hydration', () => {
        hydratedState.value = true;

        expect(renderHook(() => useFireflyAccountId()).result.current).toBeUndefined();
    });
});
