// @vitest-environment jsdom

import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => {
    const state = { isOpen: false, isAuthorized: false };
    let authorize: () => void = () => {};
    return {
        state,
        navigate: vi.fn(),
        waitForAuthorization: vi.fn(
            () =>
                new Promise<void>((resolve) => {
                    authorize = () => {
                        state.isAuthorized = true;
                        resolve();
                    };
                }),
        ),
        authorize: () => authorize(),
    };
});

vi.mock('#/hooks/useOpenFireflyWallet.js', () => ({ useOpenFireflyWallet: () => mocks.navigate }));
vi.mock('#/helpers/waitForPrivyAuthorization.js', () => ({ waitForAuthorization: mocks.waitForAuthorization }));
vi.mock('#/store/useFireflyWalletStore.js', () => ({
    useFireflyWalletStore: { getState: () => ({ isAuthorized: mocks.state.isAuthorized }) },
}));
vi.mock('#/store/useGlobalStore.js', () => ({
    useGlobalState: {
        use: {
            updateFireflyWalletIsOpen: () => (isOpen: boolean) => {
                mocks.state.isOpen = isOpen;
            },
        },
        getState: () => ({ fireflyWalletIsOpen: mocks.state.isOpen }),
    },
}));

const { useOpenFireflyWalletWhenReady } = await import('#/hooks/useOpenFireflyWalletWhenReady.js');

const PATH = '/perps?kind=place-order&coin=BTC-USDC&direction=buy';

beforeEach(() => {
    vi.clearAllMocks();
    mocks.state.isOpen = false;
    mocks.state.isAuthorized = false;
});

describe('useOpenFireflyWalletWhenReady', () => {
    test('navigates right away when the wallet is already authorized', async () => {
        mocks.state.isAuthorized = true;
        const { result } = renderHook(() => useOpenFireflyWalletWhenReady());

        await expect(result.current(PATH)).resolves.toBe(true);

        expect(mocks.waitForAuthorization).not.toHaveBeenCalled();
        expect(mocks.navigate).toHaveBeenCalledWith({ path: PATH });
    });

    test('opens the drawer before the wallet is ready and navigates once it is', async () => {
        const { result } = renderHook(() => useOpenFireflyWalletWhenReady());

        const opening = result.current(PATH);
        // The drawer is already open while the navigation still waits for the handshake.
        expect(mocks.state.isOpen).toBe(true);
        expect(mocks.navigate).not.toHaveBeenCalled();

        mocks.authorize();
        await expect(opening).resolves.toBe(true);
        expect(mocks.navigate).toHaveBeenCalledWith({ path: PATH });
    });

    test('drops the navigation when the drawer was closed while waiting', async () => {
        const { result } = renderHook(() => useOpenFireflyWalletWhenReady());

        const opening = result.current(PATH);
        mocks.state.isOpen = false;
        mocks.authorize();

        await expect(opening).resolves.toBe(false);
        expect(mocks.navigate).not.toHaveBeenCalled();
    });
});
