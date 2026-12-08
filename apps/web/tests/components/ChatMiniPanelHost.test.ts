/// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import type { DockPlacement } from '#/helpers/resolveDockLayout.js';

interface PanelProps {
    placement: DockPlacement;
    onMinimize: () => void;
    onRestore: () => void;
    onOpenFullChat: () => void;
    onMounted?: () => void;
}

// The host is memoized and takes no props, so every ambient input below is state-backed and the
// setters let a test change one and let the host react (as in DirectMessagePanelHost.test.ts).
const { accessState, canHostState, chunkState, panelProps, pathnameState, uidState, viewportState, walletPresenceSpy } =
    vi.hoisted(() => ({
        panelProps: { current: undefined as PanelProps | undefined },
        pathnameState: { set: (_value: string) => {}, initial: '/post/farcaster/0x1' },
        viewportState: { set: (_value: boolean) => {}, current: true },
        accessState: { current: true, set: (_value: boolean) => {} },
        uidState: { set: (_value: string) => {} },
        canHostState: { current: true },
        chunkState: { loaded: false },
        walletPresenceSpy: vi.fn(),
    }));

// The real loader is never called: the window's chunk loads only through the host's own import().
vi.mock('#/esm/dynamic.js', async () => {
    const { useEffect } = await import('react');
    return {
        dynamic: () =>
            function ChatMiniPanel(props: PanelProps) {
                panelProps.current = props;
                // Like the real window: the host's stand-in launcher steps aside once it mounts.
                useEffect(() => props.onMounted?.(), [props]);
                return createElement('div', { 'data-testid': 'chat-panel' });
            },
    };
});
vi.mock('#/components/ChatMiniPanel.js', () => {
    chunkState.loaded = true;
    return { ChatMiniPanel: () => null };
});
vi.mock('@dimensiondev/ui/Tooltip', () => ({
    Tooltip: ({ children }: { children: ReactNode }) => children,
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
            const [value, setValue] = useState(viewportState.current);
            viewportState.set = (next) => {
                viewportState.current = next;
                setValue(next);
            };
            return value;
        },
    };
});
vi.mock('#/hooks/useChatLauncherAccess.js', async () => {
    const { useState } = await import('react');
    return {
        useChatLauncherAccess: () => {
            const [value, setValue] = useState(accessState.current);
            accessState.set = (next) => {
                accessState.current = next;
                setValue(next);
            };
            return value;
        },
    };
});
vi.mock('#/hooks/useCurrentFireflyAccountUID.js', async () => {
    const { useState } = await import('react');
    return {
        useCurrentFireflyAccountUID: () => {
            const [value, setValue] = useState('uid-1');
            uidState.set = setValue;
            return value;
        },
    };
});
vi.mock('#/helpers/canHostFloatingWindow.js', () => ({
    FLOATING_WINDOW_MEDIA_QUERY: '(min-width: 619px)',
    canHostFloatingWindow: () => canHostState.current,
}));
vi.mock('#/hooks/useWalletDockPresence.js', () => ({
    useWalletDockPresence: () => {
        walletPresenceSpy();
        return { isPresent: true, isOpen: false, closedAffordance: 'peek' };
    },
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

function launcherButton() {
    return screen.queryByRole('button', { name: 'Firefly AI' });
}

function chatState() {
    return useDockStore.getState().companions.chat;
}

beforeEach(() => {
    // openChatMiniWindow checks the viewport itself; jsdom has no matchMedia.
    Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        value: vi.fn(() => ({ matches: viewportState.current })),
    });
});

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    panelProps.current = undefined;
    pathnameState.initial = '/post/farcaster/0x1';
    viewportState.current = true;
    accessState.current = true;
    canHostState.current = true;
    useChatHandoffStore.setState({ handoff: null });
    useDockStore.setState({ companions: { dm: 'closed', chat: 'closed' }, order: [], idleLaunchers: [] });
});

describe('ChatMiniPanelHost', () => {
    describe('the persistent launcher', () => {
        test('shows without loading the window: no panel, no chunk', () => {
            renderHost();

            expect(launcherButton()).not.toBeNull();
            expect(isPanelMounted()).toBe(false);
            expect(chunkState.loaded).toBe(false);
            expect(useDockStore.getState().idleLaunchers).toEqual(['chat']);
        });

        test('warms up the window chunk on hover or focus, without mounting the window', async () => {
            renderHost();

            await act(async () => {
                fireEvent.pointerEnter(launcherButton() as HTMLElement);
            });

            expect(chunkState.loaded).toBe(true);
            expect(isPanelMounted()).toBe(false);
            expect(chatState()).toBe('closed');
        });

        test('opens the window on a blank chat', () => {
            renderHost();

            act(() => fireEvent.click(launcherButton() as HTMLElement));

            expect(chatState()).toBe('expanded');
            expect(isPanelMounted()).toBe(true);
            expect(panelProps.current?.placement.type).toBe('panel');
            expect(useChatHandoffStore.getState().handoff).toBeNull();
            // The window's own launcher stands in for it from now on.
            expect(launcherButton()).toBeNull();
        });

        test('the window it opens restores from minimized, through its own launcher', () => {
            renderHost();
            act(() => fireEvent.click(launcherButton() as HTMLElement));

            act(() => panelProps.current?.onMinimize());
            expect(chatState()).toBe('minimized');
            expect(panelProps.current?.placement.type).toBe('launcher');
            expect(launcherButton()).toBeNull();

            act(() => panelProps.current?.onRestore());
            expect(chatState()).toBe('expanded');
            expect(panelProps.current?.placement.type).toBe('panel');
        });

        test.each([
            ['on the full chat', () => (pathnameState.initial = '/chat')],
            ['on a locale-prefixed thread of the full chat', () => (pathnameState.initial = '/en/chat/abc')],
            ['on a campaign event page', () => (pathnameState.initial = '/event/cs2')],
            ['on the Firefly is BACK notice', () => (pathnameState.initial = '/event/firefly-is-back')],
            ['on a locale-prefixed campaign event page', () => (pathnameState.initial = '/zh-Hans/event/lol-worlds')],
            ['below the floating-window cutoff', () => (viewportState.current = false)],
            ['on a page that cannot host floating windows', () => (canHostState.current = false)],
            ['without AI access (or signed out, or chat disabled)', () => (accessState.current = false)],
        ])('is not shown %s', (_label, arrange) => {
            arrange();
            renderHost();

            expect(launcherButton()).toBeNull();
            expect(useDockStore.getState().idleLaunchers).toEqual([]);
        });

        test('is shown on routes that merely start with the same text', () => {
            pathnameState.initial = '/chatter';
            renderHost();

            expect(launcherButton()).not.toBeNull();
        });

        test('is shown on the events list', () => {
            pathnameState.initial = '/events';
            renderHost();

            expect(launcherButton()).not.toBeNull();
        });

        test('reads no dock layout where it is not shown', () => {
            accessState.current = false;
            renderHost();

            act(() => window.dispatchEvent(new Event('resize')));

            expect(walletPresenceSpy).not.toHaveBeenCalled();
        });

        test('leaves the dock when the host unmounts', () => {
            const { unmount } = renderHost();

            unmount();

            expect(useDockStore.getState().idleLaunchers).toEqual([]);
        });
    });

    test('hands the window no Close callback, and stable ones for the rest', () => {
        renderHost();
        openWindow();
        const first = panelProps.current;

        expect(first).not.toHaveProperty('onClose');

        act(() => panelProps.current?.onMinimize());

        expect(panelProps.current?.onMinimize).toBe(first?.onMinimize);
        expect(panelProps.current?.onRestore).toBe(first?.onRestore);
        expect(panelProps.current?.onOpenFullChat).toBe(first?.onOpenFullChat);
    });

    describe('tears the window down by itself, then shows the launcher again where it may', () => {
        test('on the full chat, whose embed takes the handoff', () => {
            renderHost();
            openWindow();

            act(() => pathnameState.set('/en/chat/abc'));

            expect(chatState()).toBe('closed');
            expect(isPanelMounted()).toBe(false);
            expect(launcherButton()).toBeNull();

            act(() => pathnameState.set('/home'));
            expect(launcherButton()).not.toBeNull();
        });

        test('when the viewport drops below the floating-window breakpoint', () => {
            renderHost();
            openWindow();

            act(() => viewportState.set(false));

            expect(chatState()).toBe('closed');
            expect(launcherButton()).toBeNull();

            act(() => viewportState.set(true));
            expect(launcherButton()).not.toBeNull();
            expect(isPanelMounted()).toBe(false);
        });

        test('on a page that cannot host floating windows', () => {
            renderHost();
            openWindow();

            canHostState.current = false;
            act(() => pathnameState.set('/signup'));

            expect(chatState()).toBe('closed');
            expect(launcherButton()).toBeNull();

            canHostState.current = true;
            act(() => pathnameState.set('/home'));
            expect(launcherButton()).not.toBeNull();
        });

        test('on a campaign event page, whose fullscreen iframe the dock would cover', () => {
            renderHost();
            openWindow();

            act(() => pathnameState.set('/event/cs2'));

            expect(chatState()).toBe('closed');
            expect(launcherButton()).toBeNull();

            act(() => pathnameState.set('/home'));
            expect(launcherButton()).not.toBeNull();
        });

        test('when the account signs out or loses its AI access', () => {
            renderHost();
            openWindow();

            act(() => accessState.set(false));

            expect(chatState()).toBe('closed');
            expect(isPanelMounted()).toBe(false);
            expect(launcherButton()).toBeNull();
        });

        test('when the user switches to another Firefly account', () => {
            renderHost();
            openWindow();

            act(() => uidState.set('uid-2'));

            expect(chatState()).toBe('closed');
            expect(isPanelMounted()).toBe(false);
            expect(launcherButton()).not.toBeNull();
        });

        test('when the host unmounts', () => {
            const { unmount } = renderHost();
            openWindow();

            unmount();

            expect(chatState()).toBe('closed');
        });

        test('stays open on routes that merely start with the same text', () => {
            renderHost();
            openWindow();

            act(() => pathnameState.set('/chatter'));

            expect(isPanelMounted()).toBe(true);
        });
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

        test('is dropped on a campaign event page', () => {
            openWithHandoff();

            act(() => pathnameState.set('/event/cs2'));

            expect(pendingHandoff()).toBeNull();
        });

        test('is dropped when the account signs out or loses access', () => {
            openWithHandoff();

            act(() => accessState.set(false));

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

        test('is not touched by the launcher while the window is open', () => {
            openWithHandoff();

            expect(launcherButton()).toBeNull();
            expect(pendingHandoff()).toEqual(handoff);
        });
    });
});
