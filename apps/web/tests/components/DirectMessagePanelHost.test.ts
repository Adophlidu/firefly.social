/// @vitest-environment jsdom

import { act, cleanup, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import type { DirectMessagePanelTarget } from '#/controllers/openDirectMessagePanel.js';
import { OPEN_DIRECT_MESSAGE_PANEL_EVENT } from '#/controllers/openDirectMessagePanel.js';
import type { DockPlacement } from '#/helpers/resolveDockLayout.js';

interface PanelProps {
    openRequestId: number;
    target: DirectMessagePanelTarget;
    placement: DockPlacement;
    onMinimize: () => void;
    onRestore: () => void;
    onClose: () => void;
}

interface WalletPresence {
    isPresent: boolean;
    isOpen: boolean;
    closedAffordance: 'button' | 'peek' | 'none';
}

// The host is memoized and takes no props, so a re-render can only come from inside it — which is
// how the real thing behaves too. Every ambient input below is state-backed for that reason, and
// the setters let a test change one and let the host react.
const {
    canHostState,
    dockPresenceSpy,
    globalState,
    invalidateDmCounters,
    pathnameState,
    panelProps,
    panelSpy,
    viewportState,
    walletState,
} = vi.hoisted(() => {
    const panelProps: { current: PanelProps | undefined } = { current: undefined };
    const walletState = {
        current: { isPresent: true, isOpen: false, closedAffordance: 'peek' } as WalletPresence,
        set: (_value: WalletPresence) => {},
    };
    return {
        canHostState: { current: true },
        dockPresenceSpy: vi.fn(),
        panelProps,
        panelSpy: vi.fn((props: PanelProps) => {
            panelProps.current = props;
            return null;
        }),
        invalidateDmCounters: vi.fn(),
        pathnameState: { set: (_value: string) => {}, initial: '/profile/lens/alice' },
        viewportState: { set: (_value: boolean) => {} },
        walletState,
        globalState: {
            updateDirectMessagePanelIsOpen: vi.fn(),
            updateFireflyWalletIsOpen: vi.fn((isOpen: boolean) => walletState.set({ ...walletState.current, isOpen })),
        },
    };
});

vi.mock('#/esm/dynamic.js', () => ({
    dynamic: () => (props: PanelProps) => {
        panelSpy(props);
        return createElement('div', { 'data-testid': 'dm-panel' });
    },
}));
vi.mock('next/navigation.js', async () => {
    const { useState } = await import('react');
    return {
        usePathname: () => {
            const [value, setValue] = useState(pathnameState.initial);
            pathnameState.set = setValue;
            return value;
        },
        useSelectedLayoutSegments: () => ['(normal)'],
    };
});
vi.mock('#/helpers/canHostFloatingWindow.js', () => ({
    FLOATING_WINDOW_MEDIA_QUERY: '(min-width: 619px)',
    canHostFloatingWindow: () => canHostState.current,
}));
vi.mock('@dimensiondev/hooks/useMediaQuery', async () => {
    const { useState } = await import('react');
    return {
        useMediaQuery: () => {
            const [value, setValue] = useState(true);
            viewportState.set = setValue;
            return value;
        },
    };
});
vi.mock('#/hooks/useDmSession.js', () => ({ invalidateDmCounters }));
vi.mock('#/store/useGlobalStore.js', () => ({
    useGlobalState: Object.assign(() => globalState, {
        getState: () => ({
            fireflyWalletIsOpen: walletState.current.isOpen,
            updateFireflyWalletIsOpen: globalState.updateFireflyWalletIsOpen,
            updateDirectMessagePanelIsOpen: globalState.updateDirectMessagePanelIsOpen,
        }),
    }),
}));
// The wallet drawer's presence on the page and its open state, as the dock reads them.
vi.mock('#/hooks/useWalletDockPresence.js', async () => {
    const { useState } = await import('react');
    return {
        useWalletDockPresence: () => {
            dockPresenceSpy();
            const [value, setValue] = useState(walletState.current);
            walletState.set = (next) => {
                walletState.current = next;
                setValue(next);
            };
            return value;
        },
    };
});

import { DirectMessagePanelHost } from '#/components/DirectMessagePanelHost.js';
import { useDockStore } from '#/store/useDockStore.js';

const alice: DirectMessagePanelTarget = { targetUserId: '0xa11ce', name: 'Alice', handle: 'alice' };
const bob: DirectMessagePanelTarget = { targetUserId: '0xb0b', name: 'Bob', handle: 'bob' };

/** jsdom has no layout; the dock reads its column count from the root's `clientWidth`. */
function setViewportWidth(width: number) {
    act(() => {
        Object.defineProperty(document.documentElement, 'clientWidth', { configurable: true, value: width });
        window.dispatchEvent(new Event('resize'));
    });
}

function renderHost() {
    return render(createElement(DirectMessagePanelHost));
}

function openPanel(target = alice) {
    act(() => {
        window.dispatchEvent(new CustomEvent(OPEN_DIRECT_MESSAGE_PANEL_EVENT, { detail: target }));
    });
}

function isPanelMounted() {
    return screen.queryByTestId('dm-panel') !== null;
}

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    panelProps.current = undefined;
    pathnameState.initial = '/profile/lens/alice';
    canHostState.current = true;
    walletState.current = { isPresent: true, isOpen: false, closedAffordance: 'peek' };
    useDockStore.setState({ companions: { dm: 'closed', chat: 'closed' }, order: [] });
    setViewportWidth(1280);
});

describe('DirectMessagePanelHost', () => {
    test('opens the panel on the target the entry point named', () => {
        renderHost();
        expect(isPanelMounted()).toBe(false);

        openPanel();

        expect(isPanelMounted()).toBe(true);
        expect(panelProps.current?.target).toEqual(alice);
    });

    test('bumps the request id so a new target remounts the app', () => {
        renderHost();

        openPanel();
        const first = panelProps.current?.openRequestId ?? 0;
        openPanel(bob);

        expect(panelProps.current?.openRequestId).toBe(first + 1);
        expect(panelProps.current?.target).toEqual(bob);
    });

    test('restores a minimized window when the same target is opened again', () => {
        renderHost();
        openPanel();

        act(() => panelProps.current?.onMinimize());
        expect(panelProps.current?.placement.type).toBe('launcher');

        openPanel();
        expect(panelProps.current?.placement).toEqual({ type: 'panel', column: 0 });
    });

    test('restores a minimized window from its launcher', () => {
        renderHost();
        openPanel();
        act(() => panelProps.current?.onMinimize());

        act(() => panelProps.current?.onRestore());

        expect(useDockStore.getState().companions.dm).toBe('expanded');
        expect(panelProps.current?.placement).toEqual({ type: 'panel', column: 0 });
    });

    // The badge suppresses unread counts while the window is open; a launcher is not "open".
    test('lets the sidebar badge count again while the window is minimized', () => {
        renderHost();
        openPanel();
        expect(globalState.updateDirectMessagePanelIsOpen).toHaveBeenLastCalledWith(true);

        act(() => panelProps.current?.onMinimize());
        expect(globalState.updateDirectMessagePanelIsOpen).toHaveBeenLastCalledWith(false);

        act(() => panelProps.current?.onRestore());
        expect(globalState.updateDirectMessagePanelIsOpen).toHaveBeenLastCalledWith(true);
    });

    test('refreshes the badge once the window closes, never on a page that had none', () => {
        renderHost();
        expect(invalidateDmCounters).not.toHaveBeenCalled();

        openPanel();
        act(() => panelProps.current?.onClose());

        expect(isPanelMounted()).toBe(false);
        expect(invalidateDmCounters).toHaveBeenCalledOnce();
    });

    test('closes the window on the full-page route, locale prefix included', () => {
        renderHost();
        openPanel();

        act(() => pathnameState.set('/en/messages'));

        // Two live DM apps otherwise: the panel's and the one /messages embeds.
        expect(isPanelMounted()).toBe(false);
    });

    test('keeps the window open on routes that merely start with the same text', () => {
        renderHost();
        openPanel();

        act(() => pathnameState.set('/messages-archive'));

        expect(isPanelMounted()).toBe(true);
    });

    test('reads no dock placement, and ignores resizes, until a window is requested', () => {
        renderHost();
        setViewportWidth(1024);

        expect(dockPresenceSpy).not.toHaveBeenCalled();

        openPanel();
        expect(dockPresenceSpy).toHaveBeenCalled();

        act(() => panelProps.current?.onClose());
        dockPresenceSpy.mockClear();
        setViewportWidth(1280);
        expect(dockPresenceSpy).not.toHaveBeenCalled();
    });

    test('hands the panel stable callbacks', () => {
        renderHost();
        openPanel();
        const first = panelProps.current;

        act(() => panelProps.current?.onMinimize());

        expect(panelProps.current?.onMinimize).toBe(first?.onMinimize);
        expect(panelProps.current?.onRestore).toBe(first?.onRestore);
        expect(panelProps.current?.onClose).toBe(first?.onClose);
    });

    test('closes the window on a page that cannot host it after a route change', () => {
        renderHost();
        openPanel();

        canHostState.current = false;
        act(() => pathnameState.set('/signup'));

        expect(useDockStore.getState().companions.dm).toBe('closed');
        expect(isPanelMounted()).toBe(false);
    });

    test('closes the window when the viewport drops below the panel breakpoint', () => {
        renderHost();
        openPanel();

        // Below 619px the panel is display:none — an invisible but live DM app, with no way to
        // close it and the badge suppressed.
        act(() => viewportState.set(false));

        expect(isPanelMounted()).toBe(false);
        expect(invalidateDmCounters).toHaveBeenCalledOnce();
    });

    describe('with two or more columns', () => {
        test('docks left of an open wallet and leaves it open', () => {
            walletState.current = { isPresent: true, isOpen: true, closedAffordance: 'peek' };
            renderHost();
            openPanel();

            expect(globalState.updateFireflyWalletIsOpen).not.toHaveBeenCalled();
            expect(panelProps.current?.placement).toEqual({ type: 'panel', column: 1 });
            expect(globalState.updateDirectMessagePanelIsOpen).toHaveBeenLastCalledWith(true);
        });

        test('hugs the right edge while the wallet is closed and slides left while it is open', () => {
            renderHost();
            openPanel();
            expect(panelProps.current?.placement).toEqual({ type: 'panel', column: 0 });

            act(() => walletState.set({ isPresent: true, isOpen: true, closedAffordance: 'peek' }));
            expect(panelProps.current?.placement).toEqual({ type: 'panel', column: 1 });
            expect(globalState.updateDirectMessagePanelIsOpen).toHaveBeenLastCalledWith(true);

            act(() => walletState.set({ isPresent: true, isOpen: false, closedAffordance: 'peek' }));
            expect(panelProps.current?.placement).toEqual({ type: 'panel', column: 0 });
        });

        test('takes the right edge when the page has no wallet drawer', () => {
            walletState.current = { isPresent: false, isOpen: false, closedAffordance: 'none' };
            renderHost();
            openPanel();

            expect(panelProps.current?.placement).toEqual({ type: 'panel', column: 0 });
        });

        test('becomes a launcher, not closed, when another companion takes the only free column', () => {
            setViewportWidth(1024);
            walletState.current = { isPresent: true, isOpen: true, closedAffordance: 'button' };
            renderHost();
            openPanel();
            expect(panelProps.current?.placement).toEqual({ type: 'panel', column: 1 });

            act(() => useDockStore.getState().open('chat'));

            expect(isPanelMounted()).toBe(true);
            expect(panelProps.current?.placement).toEqual({ type: 'launcher', index: 0, right: 794, bottom: 16 });
            expect(globalState.updateDirectMessagePanelIsOpen).toHaveBeenLastCalledWith(false);

            // Its launcher brings it back to the front, and the chat window becomes the launcher.
            act(() => panelProps.current?.onRestore());
            expect(panelProps.current?.placement).toEqual({ type: 'panel', column: 1 });
            expect(globalState.updateDirectMessagePanelIsOpen).toHaveBeenLastCalledWith(true);

            act(() => useDockStore.getState().close('chat'));
            expect(panelProps.current?.placement).toEqual({ type: 'panel', column: 1 });
        });
    });

    describe('on a single-column viewport', () => {
        test('closes the wallet when the window opens', () => {
            setViewportWidth(700);
            walletState.current = { isPresent: true, isOpen: true, closedAffordance: 'button' };
            renderHost();
            openPanel();

            expect(globalState.updateFireflyWalletIsOpen).toHaveBeenCalledWith(false);
            expect(panelProps.current?.placement).toEqual({ type: 'panel', column: 0 });
        });

        // The wallet drawer covers the corner; the window hides underneath and returns as it was.
        test('hides the window while the wallet is open and restores it afterwards', () => {
            setViewportWidth(700);
            renderHost();
            openPanel();
            expect(globalState.updateDirectMessagePanelIsOpen).toHaveBeenLastCalledWith(true);

            act(() => walletState.set({ isPresent: true, isOpen: true, closedAffordance: 'button' }));

            expect(isPanelMounted()).toBe(true);
            expect(panelProps.current?.placement).toEqual({ type: 'hidden' });
            expect(globalState.updateDirectMessagePanelIsOpen).toHaveBeenLastCalledWith(false);
            expect(invalidateDmCounters).not.toHaveBeenCalled();

            act(() => walletState.set({ isPresent: true, isOpen: false, closedAffordance: 'button' }));

            expect(panelProps.current?.placement).toEqual({ type: 'panel', column: 0 });
            expect(panelProps.current?.target).toEqual(alice);
            expect(globalState.updateDirectMessagePanelIsOpen).toHaveBeenLastCalledWith(true);
        });

        test('brings a minimized window back as a launcher above the wallet button after the wallet closes', () => {
            setViewportWidth(700);
            walletState.current = { isPresent: true, isOpen: false, closedAffordance: 'button' };
            renderHost();
            openPanel();
            act(() => panelProps.current?.onMinimize());

            act(() => walletState.set({ isPresent: true, isOpen: true, closedAffordance: 'button' }));
            expect(panelProps.current?.placement).toEqual({ type: 'hidden' });
            act(() => walletState.set({ isPresent: true, isOpen: false, closedAffordance: 'button' }));

            expect(panelProps.current?.placement).toEqual({ type: 'launcher', index: 0, right: 0, bottom: 76 });
        });
    });
});
