/// @vitest-environment jsdom
import { AsyncStatus } from '@dimensiondev/enums';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    isLogin: true,
    uid: '42' as string | undefined,
    profile: null as { profileId: string } | null,
    status: 'idle' as string,
    ensureFireflyLensSessionInStore: vi.fn(),
}));

vi.mock('#/hooks/useIsLoginFirefly.js', () => ({ useIsLoginFirefly: () => mocks.isLogin }));
vi.mock('#/services/ensureFireflyLensSessionInStore.js', () => ({
    ensureFireflyLensSessionInStore: mocks.ensureFireflyLensSessionInStore,
}));
vi.mock('#/store/useProfileStore/useFireflyProfileStore.js', () => ({
    useFireflyProfileStore: {
        use: { currentProfile: () => (mocks.uid ? { profileId: mocks.uid } : null) },
        getState: () => ({ currentProfile: mocks.uid ? { profileId: mocks.uid } : null }),
    },
}));
vi.mock('#/store/useProfileStore/useFireflyLensProfileStore.js', () => ({
    useFireflyLensProfileStore: {
        use: { currentProfile: () => mocks.profile, status: () => mocks.status },
        getState: () => ({}),
    },
}));

const { useFireflyLensProfile } = await import('#/hooks/useFireflyLensProfile.js');

describe('useFireflyLensProfile', () => {
    let client: QueryClient;
    const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);

    beforeEach(() => {
        vi.clearAllMocks();
        client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        mocks.isLogin = true;
        mocks.uid = '42';
        mocks.profile = null;
        mocks.status = AsyncStatus.Idle;
    });

    test('loads the account once when signed in and the store is empty', async () => {
        renderHook(() => useFireflyLensProfile(), { wrapper });
        await waitFor(() => expect(mocks.ensureFireflyLensSessionInStore).toHaveBeenCalledTimes(1));

        renderHook(() => useFireflyLensProfile(), { wrapper });
        expect(mocks.ensureFireflyLensSessionInStore).toHaveBeenCalledTimes(1);
    });

    test('returns the stored account without loading it again', () => {
        mocks.profile = { profileId: '0x01' };
        const { result } = renderHook(() => useFireflyLensProfile(), { wrapper });

        expect(result.current).toEqual({ profile: mocks.profile, loading: false });
        expect(mocks.ensureFireflyLensSessionInStore).not.toHaveBeenCalled();
    });

    test('waits while the store is still restoring on page load', () => {
        mocks.status = AsyncStatus.Pending;
        const { result } = renderHook(() => useFireflyLensProfile(), { wrapper });

        expect(result.current.loading).toBe(true);
        expect(mocks.ensureFireflyLensSessionInStore).not.toHaveBeenCalled();
    });

    test('loading while the account is fetched, then settles without one', async () => {
        let resolve = () => {};
        mocks.ensureFireflyLensSessionInStore.mockReturnValueOnce(new Promise<void>((r) => (resolve = r)));
        const { result } = renderHook(() => useFireflyLensProfile(), { wrapper });

        expect(result.current.loading).toBe(true);
        resolve();
        await waitFor(() => expect(result.current).toEqual({ profile: null, loading: false }));
    });

    test('signed out: returns null and loads nothing', () => {
        mocks.isLogin = false;
        mocks.profile = { profileId: '0x01' };
        const { result } = renderHook(() => useFireflyLensProfile(), { wrapper });

        expect(result.current).toEqual({ profile: null, loading: false });
        expect(mocks.ensureFireflyLensSessionInStore).not.toHaveBeenCalled();
    });
});
