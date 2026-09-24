/// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useGlobalState } from '#/store/useGlobalStore.js';
import { subscribeToWalletPanelDismiss, withWalletPanelRequestScope } from '#/store/walletPanelRequestScope.js';

const isOpen = () => useGlobalState.getState().fireflyWalletIsOpen;
const setOpen = (open: boolean) => useGlobalState.getState().updateFireflyWalletIsOpen(open);

beforeEach(() => {
    setOpen(false);
});

describe('withWalletPanelRequestScope', () => {
    it('closes the panel the request opened', async () => {
        const result = await withWalletPanelRequestScope(async ({ wasOpen }) => {
            expect(wasOpen).toBe(false);
            setOpen(true);
            return 'signed';
        });

        expect(result).toBe('signed');
        expect(isOpen()).toBe(false);
    });

    it('keeps the panel open when the user had opened it', async () => {
        setOpen(true);

        await withWalletPanelRequestScope(async ({ wasOpen }) => {
            expect(wasOpen).toBe(true);
            return null;
        });

        expect(isOpen()).toBe(true);
    });

    it('still closes the panel when the request rejects', async () => {
        await expect(
            withWalletPanelRequestScope(async () => {
                setOpen(true);
                throw new Error('boom');
            }),
        ).rejects.toThrow('boom');

        expect(isOpen()).toBe(false);
    });
});

describe('subscribeToWalletPanelDismiss', () => {
    it('fires only on an open to closed transition', () => {
        const onDismiss = vi.fn();
        const unsubscribe = subscribeToWalletPanelDismiss(onDismiss);

        setOpen(false);
        useGlobalState.getState().updateDirectMessagePanelIsOpen(true);
        setOpen(true);
        useGlobalState.getState().updateDirectMessagePanelIsOpen(false);
        expect(onDismiss).not.toHaveBeenCalled();

        setOpen(false);
        expect(onDismiss).toHaveBeenCalledTimes(1);

        unsubscribe();
        setOpen(true);
        setOpen(false);
        expect(onDismiss).toHaveBeenCalledTimes(1);
    });
});
