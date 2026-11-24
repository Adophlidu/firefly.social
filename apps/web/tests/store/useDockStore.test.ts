/// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test } from 'vitest';

import { useDockStore } from '#/store/useDockStore.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

function setViewportWidth(width: number) {
    Object.defineProperty(document.documentElement, 'clientWidth', { configurable: true, value: width });
}

const { open, minimize, restore, close } = useDockStore.getState();

beforeEach(() => {
    useDockStore.setState({ companions: { dm: 'closed', chat: 'closed' }, order: [], idleLaunchers: [] });
    useGlobalState.getState().updateFireflyWalletIsOpen(false);
    setViewportWidth(1280);
});

afterEach(() => {
    setViewportWidth(1024);
});

describe('useDockStore', () => {
    test('opens expanded and keeps columns stable while there is room', () => {
        open('dm');
        open('chat');

        expect(useDockStore.getState().companions).toEqual({ dm: 'expanded', chat: 'expanded' });
        // Room for both: the newer one takes the next column to the left.
        expect(useDockStore.getState().order).toEqual(['dm', 'chat']);

        // Both already hold a visible column at this width, so focusing one does not swap them.
        open('chat');
        expect(useDockStore.getState().order).toEqual(['dm', 'chat']);
    });

    test('brings a companion the layout may be showing as a launcher to the front', () => {
        // Two columns, one taken by the open wallet.
        setViewportWidth(1024);
        useGlobalState.getState().updateFireflyWalletIsOpen(true);
        open('dm');
        open('chat');
        expect(useDockStore.getState().order).toEqual(['chat', 'dm']);

        open('dm');
        expect(useDockStore.getState().order).toEqual(['dm', 'chat']);

        minimize('chat');
        restore('chat');
        expect(useDockStore.getState().order).toEqual(['chat', 'dm']);
    });

    test('counts column 0 as free while the wallet is closed', () => {
        // Two columns and a closed wallet: both companions keep a column, so no reordering.
        setViewportWidth(1024);
        open('dm');
        open('chat');
        expect(useDockStore.getState().order).toEqual(['dm', 'chat']);

        open('dm');
        expect(useDockStore.getState().order).toEqual(['dm', 'chat']);
    });

    test('minimizes and restores in place', () => {
        open('dm');
        open('chat');

        minimize('dm');
        expect(useDockStore.getState().companions.dm).toBe('minimized');
        expect(useDockStore.getState().order).toEqual(['dm', 'chat']);

        restore('dm');
        expect(useDockStore.getState().companions.dm).toBe('expanded');
        expect(useDockStore.getState().order).toEqual(['dm', 'chat']);
    });

    test('re-opening a minimized companion expands it', () => {
        open('dm');
        minimize('dm');
        open('dm');

        expect(useDockStore.getState().companions.dm).toBe('expanded');
    });

    test('restore and minimize leave a closed companion closed', () => {
        restore('dm');
        minimize('chat');

        expect(useDockStore.getState().companions).toEqual({ dm: 'closed', chat: 'closed' });
        expect(useDockStore.getState().order).toEqual([]);
    });

    test('close removes the companion from the focus order', () => {
        open('dm');
        open('chat');
        close('chat');

        expect(useDockStore.getState().companions.chat).toBe('closed');
        expect(useDockStore.getState().order).toEqual(['dm']);
    });

    test('leaves the wallet open when there is a column beside it', () => {
        useGlobalState.getState().updateFireflyWalletIsOpen(true);

        open('dm');
        minimize('dm');
        restore('dm');

        expect(useGlobalState.getState().fireflyWalletIsOpen).toBe(true);
    });

    test('closes the wallet on a single-column viewport, on open and on restore', () => {
        setViewportWidth(700);
        useGlobalState.getState().updateFireflyWalletIsOpen(true);

        open('dm');
        expect(useGlobalState.getState().fireflyWalletIsOpen).toBe(false);

        minimize('dm');
        useGlobalState.getState().updateFireflyWalletIsOpen(true);
        restore('dm');
        expect(useGlobalState.getState().fireflyWalletIsOpen).toBe(false);
    });

    // A 15px scrollbar takes 814px down to one column; the fixed `w-full` dock excludes it too.
    test('counts columns without the scrollbar', () => {
        Object.defineProperty(window, 'innerWidth', { configurable: true, value: 814 });
        setViewportWidth(799);
        useGlobalState.getState().updateFireflyWalletIsOpen(true);

        open('dm');

        expect(useGlobalState.getState().fireflyWalletIsOpen).toBe(false);
    });

    test('registers an idle launcher once, independent of the companion opening or closing', () => {
        const { setIdleLauncher } = useDockStore.getState();

        setIdleLauncher('chat', true);
        setIdleLauncher('chat', true);
        expect(useDockStore.getState().idleLaunchers).toEqual(['chat']);

        open('chat');
        close('chat');
        expect(useDockStore.getState().idleLaunchers).toEqual(['chat']);

        setIdleLauncher('chat', false);
        expect(useDockStore.getState().idleLaunchers).toEqual([]);
    });
});
