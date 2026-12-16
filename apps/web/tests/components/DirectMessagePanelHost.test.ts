/// @vitest-environment jsdom

import { act, cleanup, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import type { DirectMessagePanelTarget } from '#/controllers/openDirectMessagePanel.js';
import { OPEN_DIRECT_MESSAGE_PANEL_EVENT } from '#/controllers/openDirectMessagePanel.js';
import type { DockPlacement } from '#/helpers/resolveDockLayout.js';

interface PanelProps {
    openRequestId: number;
    target: DirectMessagePanelTarget;
    placement: DockPlacement;
    onMinimize: () => void;
    onClose: () => void;
}

const { canHostState, globalState, invalidateDmCounters, pathnameState, panelProps, panelSpy, viewportState } =
    vi.hoisted(() => {
        const panelProps: { current: PanelProps | undefined } = { current: undefined };
        return {
            canHostState: { current: true },
            panelProps,
            panelSpy: vi.fn((props: PanelProps) => {
                panelProps.current = props;
                return null;
            }),
            invalidateDmCounters: vi.fn(),
            pathnameState: { set: (_value: string) => {}, initial: '/profile/lens/alice' },
            viewportState: { set: (_value: boolean) => {} },
            globalState: {
                fireflyWalletIsOpen: false,
                updateDirectMessagePanelIsOpen: vi.fn(),
                updateFireflyWalletIsOpen: vi.fn((isOpen: boolean) => {
                    globalState.fireflyWalletIsOpen = isOpen;
                }),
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
        getState: () => globalState,
    }),
}));

import { DirectMessagePanelHost } from '#/components/DirectMessagePanelHost.js';
import { resetDockStoreForTest, useDockStore } from '#/store/useDockStore.js';

const alice: DirectMessagePanelTarget = { targetUserId: '0xa11ce', name: 'Alice', handle: 'alice' };
const bob: DirectMessagePanelTarget = { targetUserId: '0xb0b', name: 'Bob', handle: 'bob' };

function setViewportWidth(width: number) {
    act(() => {
        vi.spyOn(document.documentElement, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, width, 0));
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

beforeEach(() => {
    setViewportWidth(1440);
});

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    panelProps.current = undefined;
    pathnameState.initial = '/profile/lens/alice';
    canHostState.current = true;
    globalState.fireflyWalletIsOpen = false;
    resetDockStoreForTest();
});

describe('DirectMessagePanelHost', () => {
    test('opens the panel on the target and registers an ephemeral Dock chip', () => {
        renderHost();
        expect(isPanelMounted()).toBe(false);
        expect(useDockStore.getState().dmChip).toBeNull();

        openPanel();

        expect(isPanelMounted()).toBe(true);
        expect(panelProps.current?.target).toEqual(alice);
        expect(useDockStore.getState().dmChip).toEqual({
            label: 'Conversation with Alice',
            name: 'Alice',
            avatarUrl: undefined,
        });
    });

    test('bumps the request id when opening a new target', () => {
        renderHost();

        openPanel();
        const first = panelProps.current?.openRequestId ?? 0;
        openPanel(bob);

        expect(panelProps.current?.openRequestId).toBe(first + 1);
        expect(panelProps.current?.target).toEqual(bob);
        expect(useDockStore.getState().dmChip?.name).toBe('Bob');
    });

    test('minimizes in place and restores when opened again', () => {
        renderHost();
        openPanel();

        act(() => panelProps.current?.onMinimize());
        expect(panelProps.current?.placement.type).toBe('minimized');
        expect(globalState.updateDirectMessagePanelIsOpen).toHaveBeenLastCalledWith(false);
        // Chip remains in the Dock while minimized so the user can toggle back.
        expect(useDockStore.getState().dmChip?.name).toBe('Alice');

        openPanel();
        expect(panelProps.current?.placement.type).toBe('panel');
        expect(globalState.updateDirectMessagePanelIsOpen).toHaveBeenLastCalledWith(true);
    });

    test('refreshes unread counters and clears the Dock chip when closed', () => {
        renderHost();
        expect(invalidateDmCounters).not.toHaveBeenCalled();

        openPanel();
        act(() => panelProps.current?.onClose());

        expect(isPanelMounted()).toBe(false);
        expect(useDockStore.getState().dmChip).toBeNull();
        expect(invalidateDmCounters).toHaveBeenCalledOnce();
    });

    test('closes on /messages, non-host routes, and below the desktop breakpoint', () => {
        renderHost();
        openPanel();

        act(() => pathnameState.set('/en/messages'));
        expect(isPanelMounted()).toBe(false);

        act(() => pathnameState.set('/profile/lens/alice'));
        openPanel();
        canHostState.current = false;
        act(() => pathnameState.set('/signup'));
        expect(isPanelMounted()).toBe(false);

        canHostState.current = true;
        act(() => pathnameState.set('/profile/lens/alice'));
        openPanel();
        act(() => viewportState.set(false));
        expect(isPanelMounted()).toBe(false);
    });

    test('docks beside an open wallet on wide viewports (>= 1200px) and replaces it on compact (< 1200px)', () => {
        renderHost();

        act(() => useDockStore.getState().open('wallet'));
        openPanel();
        expect(panelProps.current?.placement).toMatchObject({ type: 'panel', column: 1 });
        expect(useDockStore.getState().panels.wallet).toBe('expanded');

        // On compact (< 1200px), opening DM collapses Wallet.
        setViewportWidth(1100);
        act(() => useDockStore.getState().open('wallet'));
        openPanel();
        expect(useDockStore.getState().panels.wallet).toBe('minimized');
        expect(globalState.updateFireflyWalletIsOpen).toHaveBeenLastCalledWith(false);
        expect(panelProps.current?.placement).toMatchObject({ type: 'panel', column: 0 });
    });
});
