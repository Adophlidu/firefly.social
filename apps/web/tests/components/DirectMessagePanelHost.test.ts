/// @vitest-environment jsdom

import { act, cleanup, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import type { DirectMessagePanelTarget } from '#/controllers/openDirectMessagePanel.js';
import { OPEN_DIRECT_MESSAGE_PANEL_EVENT } from '#/controllers/openDirectMessagePanel.js';

interface PanelProps {
    openRequestId: number;
    target: DirectMessagePanelTarget;
    isHidden: boolean;
    isMinimized: boolean;
    onMinimizedChange: (isMinimized: boolean) => void;
    onClose: () => void;
}

// The host is memoized and takes no props, so a re-render can only come from inside it — which is
// how the real thing behaves too. Every ambient input below is state-backed for that reason, and
// the setters let a test change one and let the host react.
const { globalState, invalidateDmCounters, pathnameState, panelProps, panelSpy, viewportState } = vi.hoisted(() => {
    const panelProps: { current: PanelProps | undefined } = { current: undefined };
    return {
        panelProps,
        panelSpy: vi.fn((props: PanelProps) => {
            panelProps.current = props;
            return null;
        }),
        invalidateDmCounters: vi.fn(),
        pathnameState: { set: (_value: string) => {}, initial: '/profile/lens/alice' },
        viewportState: { set: (_value: boolean) => {} },
        globalState: {
            set: (_value: boolean) => {},
            updateDirectMessagePanelIsOpen: vi.fn(),
            updateFireflyWalletIsOpen: vi.fn(),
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
    };
});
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
vi.mock('#/store/useGlobalStore.js', async () => {
    const { useState } = await import('react');
    return {
        useGlobalState: Object.assign(() => globalState, {
            use: {
                fireflyWalletIsOpen: () => {
                    const [value, setValue] = useState(false);
                    globalState.set = setValue;
                    return value;
                },
            },
        }),
    };
});

import { DirectMessagePanelHost } from '#/components/DirectMessagePanelHost.js';

const alice: DirectMessagePanelTarget = { targetUserId: '0xa11ce', name: 'Alice', handle: 'alice' };
const bob: DirectMessagePanelTarget = { targetUserId: '0xb0b', name: 'Bob', handle: 'bob' };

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
});

describe('DirectMessagePanelHost', () => {
    test('opens the panel on the target the entry point named', () => {
        renderHost();
        expect(isPanelMounted()).toBe(false);

        openPanel();

        expect(isPanelMounted()).toBe(true);
        expect(panelProps.current?.target).toEqual(alice);
        expect(globalState.updateFireflyWalletIsOpen).toHaveBeenCalledWith(false);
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

        act(() => panelProps.current?.onMinimizedChange(true));
        expect(panelProps.current?.isMinimized).toBe(true);

        openPanel();
        expect(panelProps.current?.isMinimized).toBe(false);
    });

    // The badge suppresses unread counts while the window is open; minimized is not "open".
    test('lets the sidebar badge count again while the window is minimized', () => {
        renderHost();
        openPanel();
        expect(globalState.updateDirectMessagePanelIsOpen).toHaveBeenLastCalledWith(true);

        act(() => panelProps.current?.onMinimizedChange(true));
        expect(globalState.updateDirectMessagePanelIsOpen).toHaveBeenLastCalledWith(false);

        act(() => panelProps.current?.onMinimizedChange(false));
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

    test('closes the window when the viewport drops below the panel breakpoint', () => {
        renderHost();
        openPanel();

        // Below 619px the panel is display:none — an invisible but live DM app, with no way to
        // close it and the badge suppressed.
        act(() => viewportState.set(false));

        expect(isPanelMounted()).toBe(false);
        expect(invalidateDmCounters).toHaveBeenCalledOnce();
    });

    // The wallet drawer takes the same slot; the window hides underneath and returns as it was.
    test('hides the window while the wallet is open and restores it afterwards', () => {
        renderHost();
        openPanel();
        expect(globalState.updateDirectMessagePanelIsOpen).toHaveBeenLastCalledWith(true);

        act(() => globalState.set(true));

        expect(isPanelMounted()).toBe(true);
        expect(panelProps.current?.isHidden).toBe(true);
        expect(globalState.updateDirectMessagePanelIsOpen).toHaveBeenLastCalledWith(false);
        expect(invalidateDmCounters).not.toHaveBeenCalled();

        act(() => globalState.set(false));

        expect(panelProps.current?.isHidden).toBe(false);
        expect(panelProps.current?.target).toEqual(alice);
        expect(globalState.updateDirectMessagePanelIsOpen).toHaveBeenLastCalledWith(true);
    });

    test('brings a minimized window back minimized after the wallet closes', () => {
        renderHost();
        openPanel();
        act(() => panelProps.current?.onMinimizedChange(true));

        act(() => globalState.set(true));
        act(() => globalState.set(false));

        expect(panelProps.current?.isHidden).toBe(false);
        expect(panelProps.current?.isMinimized).toBe(true);
    });
});
