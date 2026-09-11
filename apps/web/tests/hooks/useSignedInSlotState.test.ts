/// @vitest-environment jsdom

import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { useSignedInSlotState } from '#/hooks/useSignedInSlotState.js';

const { sessionState } = vi.hoisted(() => ({
    sessionState: { profilesReady: true },
}));

vi.mock('#/hooks/usePersistedProfilesReady.js', () => ({
    usePersistedProfilesReady: () => sessionState.profilesReady,
}));

afterEach(() => {
    sessionState.profilesReady = true;
});

describe('useSignedInSlotState', () => {
    test('is signed-in once the persisted profiles are ready with a session', () => {
        expect(renderHook(() => useSignedInSlotState(true)).result.current).toBe('signed-in');
    });

    test('is pending until the persisted profiles are ready, whatever the session flag says', () => {
        sessionState.profilesReady = false;

        expect(renderHook(() => useSignedInSlotState(true)).result.current).toBe('pending');
        expect(renderHook(() => useSignedInSlotState(false)).result.current).toBe('pending');
    });

    test('is signed-out only once the persisted profiles are ready', () => {
        expect(renderHook(() => useSignedInSlotState(false)).result.current).toBe('signed-out');
    });
});
