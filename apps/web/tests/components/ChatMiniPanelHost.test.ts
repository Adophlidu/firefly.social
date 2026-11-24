/// @vitest-environment jsdom

import { act, cleanup, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import type { DockPlacement } from '#/helpers/resolveDockLayout.js';

interface PanelProps {
    placement: DockPlacement;
    onMinimize: () => void;
    onRestore: () => void;
    onClose: () => void;
    onOpenFullChat: () => void;
}

interface AccessState {
    isLogin: boolean;
    hasAccess: boolean;
    isLoading: boolean;
}

// The host is memoized and takes no props, so every ambient input below is state-backed and the
// setters let a test change one and let the host react (as in DirectMessagePanelHost.test.ts).
const { accessState, canHostState, panelProps, pathnameState, useChatAccessSpy, viewportState } = vi.hoisted(() => ({
    panelProps: { current: undefined as PanelProps | undefined },
    pathnameState: { set: (_value: string) => {}, initial: '/post/farcaster/0x1' },
    viewportState: { set: (_value: boolean) => {} },
    accessState: {
        current: { isLogin: true, hasAccess: true, isLoading: false } as AccessState,
        set: (_value: AccessState) => {},
    },
    canHostState: { current: true },
    useChatAccessSpy: vi.fn(),
}));

vi.mock('#/esm/dynamic.js', () => ({
    dynamic: () => (props: PanelProps) => {
        panelProps.current = props;
        return createElement('div', { 'data-testid': 'chat-panel' });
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
vi.mock('#/hooks/useChatAccess.js', async () => {
    const { useState } = await import('react');
    return {
        useChatAccess: () => {
            useChatAccessSpy();
            const [value, setValue] = useState(accessState.current);
            accessState.set = (next) => {
                accessState.current = next;
                setValue(next);
            };
            return value;
        },
    };
});
vi.mock('#/helpers/canHostFloatingWindow.js', () => ({
    FLOATING_WINDOW_MEDIA_QUERY: '(min-width: 619px)',
    canHostFloatingWindow: () => canHostState.current,
}));
vi.mock('#/hooks/useWalletDockPresence.js', () => ({
    useWalletDockPresence: () => ({ isPresent: true, isOpen: false, closedAffordance: 'peek' }),
}));

import { ChatMiniPanelHost } from '#/components/ChatMiniPanelHost.js';
import { useChatHandoffStore } from '#/store/useChatHandoffStore.js';
import { useDockStore } from '#/store/useDockStore.js';

const handoff = { tool: { name: '@firefly/social-post', payload: { id: '1' } }, autoSend: true };

function renderHost() {
    return render(createElement(ChatMiniPanelHost));
}

function openWindow() {
    act(() => useDockStore.getState().open('chat'));
}

function isPanelMounted() {
    return screen.queryByTestId('chat-panel') !== null;
}

function chatState() {
    return useDockStore.getState().companions.chat;
}

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    panelProps.current = undefined;
    pathnameState.initial = '/post/farcaster/0x1';
    accessState.current = { isLogin: true, hasAccess: true, isLoading: false };
    useChatHandoffStore.setState({ handoff: null });
    canHostState.current = true;
    useDockStore.setState({ companions: { dm: 'closed', chat: 'closed' }, order: [] });
});

describe('ChatMiniPanelHost', () => {
    test('renders nothing, and asks for no quota, until the window is first opened', () => {
        renderHost();

        expect(isPanelMounted()).toBe(false);
        expect(useChatAccessSpy).not.toHaveBeenCalled();

        openWindow();

        expect(isPanelMounted()).toBe(true);
        expect(panelProps.current?.placement.type).toBe('panel');
    });

    test('minimizes, restores and closes through the dock store', () => {
        renderHost();
        openWindow();

        act(() => panelProps.current?.onMinimize());
        expect(chatState()).toBe('minimized');
        expect(panelProps.current?.placement.type).toBe('launcher');
        expect(isPanelMounted()).toBe(true);

        act(() => panelProps.current?.onRestore());
        expect(chatState()).toBe('expanded');
        expect(panelProps.current?.placement.type).toBe('panel');

        act(() => panelProps.current?.onClose());
        expect(chatState()).toBe('closed');
        expect(isPanelMounted()).toBe(false);
    });

    test('closes on the full chat, whose embed takes the handoff', () => {
        renderHost();
        openWindow();

        act(() => pathnameState.set('/en/chat/abc'));

        expect(chatState()).toBe('closed');
        expect(isPanelMounted()).toBe(false);
    });

    test('stays open on routes that merely start with the same text', () => {
        renderHost();
        openWindow();

        act(() => pathnameState.set('/chatter'));

        expect(isPanelMounted()).toBe(true);
    });

    test('closes when the viewport drops below the floating-window breakpoint', () => {
        renderHost();
        openWindow();

        act(() => viewportState.set(false));

        expect(chatState()).toBe('closed');
    });

    test('closes on a page that cannot host floating windows', () => {
        renderHost();
        openWindow();

        canHostState.current = false;
        act(() => pathnameState.set('/signup'));

        expect(chatState()).toBe('closed');
    });

    test('closes when the account loses chat access, not while access is loading', () => {
        renderHost();
        openWindow();

        act(() => accessState.set({ isLogin: true, hasAccess: false, isLoading: true }));
        expect(chatState()).toBe('expanded');

        act(() => accessState.set({ isLogin: true, hasAccess: false, isLoading: false }));
        expect(chatState()).toBe('closed');
        expect(isPanelMounted()).toBe(false);
    });

    // The quota snapshot outlives a logout, so access alone would keep the last account's thread up.
    test('closes on sign-out even while the old quota still grants access', () => {
        renderHost();
        openWindow();

        act(() => accessState.set({ isLogin: false, hasAccess: true, isLoading: false }));

        expect(chatState()).toBe('closed');
        expect(isPanelMounted()).toBe(false);
    });

    test('hands the panel stable callbacks', () => {
        renderHost();
        openWindow();
        const first = panelProps.current;

        act(() => panelProps.current?.onMinimize());

        expect(panelProps.current?.onMinimize).toBe(first?.onMinimize);
        expect(panelProps.current?.onRestore).toBe(first?.onRestore);
        expect(panelProps.current?.onClose).toBe(first?.onClose);
        expect(panelProps.current?.onOpenFullChat).toBe(first?.onOpenFullChat);
    });

    test('does not ask for the quota once the window is closed again', () => {
        renderHost();
        openWindow();
        act(() => panelProps.current?.onClose());
        useChatAccessSpy.mockClear();

        act(() => window.dispatchEvent(new Event('resize')));
        act(() => pathnameState.set('/home'));

        expect(useChatAccessSpy).not.toHaveBeenCalled();
    });

    describe('a handoff the frame has not taken', () => {
        function openWithHandoff() {
            renderHost();
            act(() => {
                useChatHandoffStore.getState().set(handoff);
                useDockStore.getState().open('chat');
            });
        }

        function pendingHandoff() {
            return useChatHandoffStore.getState().handoff;
        }

        test('is dropped when the user closes the window', () => {
            openWithHandoff();

            act(() => panelProps.current?.onClose());

            expect(pendingHandoff()).toBeNull();
        });

        test('is dropped when the viewport drops below the breakpoint', () => {
            openWithHandoff();

            act(() => viewportState.set(false));

            expect(pendingHandoff()).toBeNull();
        });

        test('is dropped on a page that cannot host the window', () => {
            openWithHandoff();

            canHostState.current = false;
            act(() => pathnameState.set('/signup'));

            expect(pendingHandoff()).toBeNull();
        });

        test('is dropped when the account signs out or loses access', () => {
            openWithHandoff();
            act(() => accessState.set({ isLogin: false, hasAccess: false, isLoading: false }));
            expect(pendingHandoff()).toBeNull();

            cleanup();
            accessState.current = { isLogin: true, hasAccess: true, isLoading: false };
            openWithHandoff();
            act(() => accessState.set({ isLogin: true, hasAccess: false, isLoading: false }));
            expect(pendingHandoff()).toBeNull();
        });

        test('is kept for the full chat the window hands over to', () => {
            openWithHandoff();

            act(() => panelProps.current?.onOpenFullChat());
            act(() => pathnameState.set('/chat/abc'));

            expect(chatState()).toBe('closed');
            expect(pendingHandoff()).toEqual(handoff);
        });

        test('is kept when the user navigates to the full chat', () => {
            openWithHandoff();

            act(() => pathnameState.set('/chat'));

            expect(chatState()).toBe('closed');
            expect(pendingHandoff()).toEqual(handoff);
        });
    });

    test('closes the window when the host unmounts', () => {
        const { unmount } = renderHost();
        openWindow();

        unmount();

        expect(chatState()).toBe('closed');
    });
});
