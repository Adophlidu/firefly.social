/// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import {
    connectWalletDockSync,
    isWalletActivelyAttached,
    resetDockStoreForTest,
    useDockStore,
} from '#/store/useDockStore.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

function setViewportWidth(width: number) {
    vi.spyOn(document.documentElement, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, width, 0));
}

let disconnectSync: (() => void) | null = null;

beforeEach(() => {
    resetDockStoreForTest();
    useGlobalState.getState().updateFireflyWalletIsOpen(false);
    setViewportWidth(1440);
    disconnectSync = connectWalletDockSync();
});

afterEach(() => {
    disconnectSync?.();
    disconnectSync = null;
    resetDockStoreForTest();
    useGlobalState.getState().updateFireflyWalletIsOpen(false);
    setViewportWidth(1024);
});

describe('useDockStore — wide mode (>= 1200px)', () => {
    test('allows up to 2 panels expanded side-by-side in open order', () => {
        const { open } = useDockStore.getState();

        open('wallet');
        open('chat');

        expect(useDockStore.getState().panels.wallet).toBe('expanded');
        expect(useDockStore.getState().panels.chat).toBe('expanded');
        expect(useDockStore.getState().expandedOrder).toEqual(['wallet', 'chat']);
        expect(useDockStore.getState().lastFocusedId).toBe('chat');
        expect(useGlobalState.getState().fireflyWalletIsOpen).toBe(true);
    });

    test('evicts the earliest-opened panel when a 3rd panel opens', () => {
        const { open } = useDockStore.getState();

        open('wallet');
        open('chat');
        open('groupChat');

        expect(useDockStore.getState().expandedOrder).toEqual(['chat', 'groupChat']);
        expect(useDockStore.getState().panels.wallet).toBe('minimized');
        expect(useDockStore.getState().panels.chat).toBe('expanded');
        expect(useDockStore.getState().panels.groupChat).toBe('expanded');
        expect(useDockStore.getState().lastFocusedId).toBe('groupChat');
        expect(useGlobalState.getState().fireflyWalletIsOpen).toBe(false);
    });

    test('toggles an already-expanded panel back to minimized', () => {
        const { open, toggle } = useDockStore.getState();

        open('wallet');
        open('chat');

        toggle('chat');
        expect(useDockStore.getState().panels.chat).toBe('minimized');
        expect(useDockStore.getState().expandedOrder).toEqual(['wallet']);
        expect(useDockStore.getState().lastFocusedId).toBe('wallet');

        toggle('chat');
        expect(useDockStore.getState().panels.chat).toBe('expanded');
        expect(useDockStore.getState().expandedOrder).toEqual(['wallet', 'chat']);
        expect(useDockStore.getState().lastFocusedId).toBe('chat');
    });

    test('re-opening an already-expanded panel keeps its column and updates lastFocusedId', () => {
        const { open } = useDockStore.getState();

        open('wallet');
        open('chat');
        open('wallet');

        expect(useDockStore.getState().expandedOrder).toEqual(['wallet', 'chat']);
        expect(useDockStore.getState().lastFocusedId).toBe('wallet');
    });
});

describe('useDockStore — compact mode (< 1200px)', () => {
    beforeEach(() => {
        setViewportWidth(1199);
    });

    test('enforces single-panel mutual exclusion when switching between modules', () => {
        const { open, toggle } = useDockStore.getState();

        open('wallet');
        expect(useDockStore.getState().expandedOrder).toEqual(['wallet']);
        expect(useGlobalState.getState().fireflyWalletIsOpen).toBe(true);

        open('chat');
        expect(useDockStore.getState().expandedOrder).toEqual(['chat']);
        expect(useDockStore.getState().panels.wallet).toBe('minimized');
        expect(useDockStore.getState().panels.chat).toBe('expanded');
        expect(useGlobalState.getState().fireflyWalletIsOpen).toBe(false);

        toggle('chat');
        expect(useDockStore.getState().expandedOrder).toEqual([]);
        expect(useDockStore.getState().panels.chat).toBe('minimized');
    });

    test('collapses an open companion when an external business trigger opens Firefly Wallet', () => {
        const { open } = useDockStore.getState();

        open('chat');
        expect(useDockStore.getState().panels.chat).toBe('expanded');

        // External trigger (e.g., Swap button, Portfolio Tokens card, Perps order)
        useGlobalState.getState().updateFireflyWalletIsOpen(true);

        expect(useDockStore.getState().panels.wallet).toBe('expanded');
        expect(useDockStore.getState().panels.chat).toBe('minimized');
        expect(useDockStore.getState().expandedOrder).toEqual(['wallet']);
        expect(useDockStore.getState().lastFocusedId).toBe('wallet');
    });

    test('counts columns using the root element width (excluding scrollbar and gutter)', () => {
        Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1208 });
        setViewportWidth(1193);

        useGlobalState.getState().updateFireflyWalletIsOpen(true);
        useDockStore.getState().open('dm');

        expect(useGlobalState.getState().fireflyWalletIsOpen).toBe(false);
        expect(useDockStore.getState().expandedOrder).toEqual(['dm']);
    });
});

describe('useDockStore — resize degradation & lifecycle', () => {
    test('retains the most recently focused panel when resizing from >= 1200px to < 1200px', () => {
        const { open, focusPanel, enforceViewportLimit } = useDockStore.getState();

        open('wallet');
        open('chat');
        // User clicks/interacts inside Wallet so it becomes the most recently focused window.
        focusPanel('wallet');
        expect(useDockStore.getState().lastFocusedId).toBe('wallet');

        setViewportWidth(1100);
        enforceViewportLimit(1100);

        expect(useDockStore.getState().expandedOrder).toEqual(['wallet']);
        expect(useDockStore.getState().panels.wallet).toBe('expanded');
        expect(useDockStore.getState().panels.chat).toBe('minimized');
        expect(useGlobalState.getState().fireflyWalletIsOpen).toBe(true);

        // Widening back above 1200px does not spontaneously reopen collapsed panels.
        setViewportWidth(1400);
        enforceViewportLimit(1400);
        expect(useDockStore.getState().expandedOrder).toEqual(['wallet']);
        expect(useDockStore.getState().panels.chat).toBe('minimized');
    });

    test('closes wallet on resize downgrade when another panel was focused more recently', () => {
        const { open, enforceViewportLimit } = useDockStore.getState();

        open('wallet');
        open('chat');
        // chat was opened last -> lastFocusedId is 'chat'

        setViewportWidth(1000);
        enforceViewportLimit(1000);

        expect(useDockStore.getState().expandedOrder).toEqual(['chat']);
        expect(useDockStore.getState().panels.wallet).toBe('minimized');
        expect(useGlobalState.getState().fireflyWalletIsOpen).toBe(false);
    });

    test('restore and minimize leave a closed panel closed', () => {
        const { minimize, restore } = useDockStore.getState();

        restore('dm');
        minimize('chat');

        expect(useDockStore.getState().panels.dm).toBe('closed');
        expect(useDockStore.getState().panels.chat).toBe('closed');
        expect(useDockStore.getState().expandedOrder).toEqual([]);
    });

    test('close removes the panel from expandedOrder and updates lastFocusedId', () => {
        const { open, close } = useDockStore.getState();

        open('dm');
        open('chat');
        close('chat');

        expect(useDockStore.getState().panels.chat).toBe('closed');
        expect(useDockStore.getState().expandedOrder).toEqual(['dm']);
        expect(useDockStore.getState().lastFocusedId).toBe('dm');
    });

    test('stores dragged dockX in memory and defaults to null on fresh store state', () => {
        expect(useDockStore.getState().dockX).toBeNull();

        useDockStore.getState().setDockX(540);
        expect(useDockStore.getState().dockX).toBe(540);

        useDockStore.getState().setDockX(null);
        expect(useDockStore.getState().dockX).toBeNull();
    });

    test('syncs external wallet close back into dock expandedOrder', () => {
        const { open } = useDockStore.getState();

        open('wallet');
        open('chat');
        useGlobalState.getState().updateFireflyWalletIsOpen(false);

        expect(useDockStore.getState().panels.wallet).toBe('minimized');
        expect(useDockStore.getState().expandedOrder).toEqual(['chat']);
    });
});

describe('useDockStore — wallet attach/detach mode', () => {
    test('defaults attached on attach-default routes at >= 1280px and supports manual toggle', () => {
        const store = useDockStore.getState();
        store.setWalletAttachDefault(true);
        store.open('wallet');

        expect(isWalletActivelyAttached(useDockStore.getState(), 1280)).toBe(true);
        expect(isWalletActivelyAttached(useDockStore.getState(), 1279)).toBe(false);

        store.toggleWalletAttach();
        expect(useDockStore.getState().walletAttachOverride).toBe('floating');
        expect(isWalletActivelyAttached(useDockStore.getState(), 1440)).toBe(false);

        store.toggleWalletAttach();
        expect(useDockStore.getState().walletAttachOverride).toBe('attached');
        expect(isWalletActivelyAttached(useDockStore.getState(), 1440)).toBe(true);

        // Switching route family resets the manual override to the new route's default.
        store.setWalletAttachDefault(false);
        expect(useDockStore.getState().walletAttachOverride).toBeNull();
        expect(isWalletActivelyAttached(useDockStore.getState(), 1440)).toBe(false);
    });

    test('protects an attached wallet from eviction when switching floating panels in wide mode', () => {
        const store = useDockStore.getState();
        store.setWalletAttachDefault(true);
        store.open('wallet');
        store.open('chat');

        expect(useDockStore.getState().expandedOrder).toEqual(['wallet', 'chat']);

        // Opening a 2nd floating panel evicts the floating AI panel while keeping attached Wallet pinned.
        store.open('groupChat');
        expect(useDockStore.getState().expandedOrder).toEqual(['wallet', 'groupChat']);
        expect(useDockStore.getState().panels.wallet).toBe('expanded');
        expect(useDockStore.getState().panels.chat).toBe('minimized');
        expect(useDockStore.getState().panels.groupChat).toBe('expanded');
        expect(useGlobalState.getState().fireflyWalletIsOpen).toBe(true);
    });
});
