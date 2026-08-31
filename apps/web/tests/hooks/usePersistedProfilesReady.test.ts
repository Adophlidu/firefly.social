// @vitest-environment jsdom

import { AsyncStatus } from '@dimensiondev/enums';
import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const { state, stores } = vi.hoisted(() => {
    const store = (key: string) => ({
        key,
        use: { status: () => state.statuses[key] },
    });
    const state = {
        hydration: {
            bsky: false,
            farcaster: false,
            firefly: false,
            lens: false,
            twitter: false,
        } as Record<string, boolean>,
        statuses: {} as Record<string, AsyncStatus>,
    };
    return {
        state,
        stores: {
            bsky: store('bsky'),
            farcaster: store('farcaster'),
            firefly: store('firefly'),
            lens: store('lens'),
            twitter: store('twitter'),
        },
    };
});

vi.mock('#/hooks/usePersistHydrated.js', () => ({
    usePersistHydrated: (store: { key: string }) => state.hydration[store.key],
}));
vi.mock('#/store/useProfileStore/useBskyProfileStore.js', () => ({ useBskyProfileStore: stores.bsky }));
vi.mock('#/store/useProfileStore/useFarcasterProfileStore.js', () => ({
    useFarcasterProfileStore: stores.farcaster,
}));
vi.mock('#/store/useProfileStore/useFireflyProfileStore.js', () => ({ useFireflyProfileStore: stores.firefly }));
vi.mock('#/store/useProfileStore/useLensProfileStore.js', () => ({ useLensProfileStore: stores.lens }));
vi.mock('#/store/useProfileStore/useTwitterProfileStore.js', () => ({ useTwitterProfileStore: stores.twitter }));

import { usePersistedProfilesReady } from '#/hooks/usePersistedProfilesReady.js';

function markAll(hydrated: boolean, status: AsyncStatus) {
    for (const key of Object.keys(state.hydration)) {
        state.hydration[key] = hydrated;
        state.statuses[key] = status;
    }
}

describe('usePersistedProfilesReady', () => {
    beforeEach(() => {
        markAll(false, AsyncStatus.Pending);
    });
    afterEach(cleanup);

    test('is false before persist rehydration finishes', () => {
        const { result } = renderHook(() => usePersistedProfilesReady());
        expect(result.current).toBe(false);
    });

    test('is false while any store is still restoring after rehydration', () => {
        markAll(true, AsyncStatus.Idle);
        state.statuses.farcaster = AsyncStatus.Pending;
        const { result } = renderHook(() => usePersistedProfilesReady());
        expect(result.current).toBe(false);
    });

    test('is true once every store has rehydrated and left Pending', () => {
        markAll(true, AsyncStatus.Idle);
        const { result } = renderHook(() => usePersistedProfilesReady());
        expect(result.current).toBe(true);
    });
});
