/// @vitest-environment jsdom

import { act, cleanup, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import type { DockPlacement } from '#/helpers/resolveDockLayout.js';

interface PanelProps {
    placement: DockPlacement;
    onMinimize: () => void;
    onOpenFullChat: () => void;
}

const { accessState, canHostState, chunkState, panelProps, pathnameState, uidState, viewportState } = vi.hoisted(
    () => ({
        panelProps: { current: undefined as PanelProps | undefined },
        pathnameState: { set: (_value: string) => {}, initial: '/post/farcaster/0x1' },
        viewportState: { set: (_value: boolean) => {}, current: true },
        accessState: { current: true, set: (_value: boolean) => {} },
        uidState: { set: (_value: string) => {} },
        canHostState: { current: true },
        chunkState: { loaded: false },
    }),
);

vi.mock('#/esm/dynamic.js', () => ({
    dynamic: () =>
        function ChatMiniPanel(props: PanelProps) {
            panelProps.current = props;
            return createElement('div', { 'data-testid': 'chat-panel' });
        },
}));
vi.mock('#/components/ChatMiniPanel.js', () => {
    chunkState.loaded = true;
    return { ChatMiniPanel: () => null };
});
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

import { ChatMiniPanelHost } from '#/components/ChatMiniPanelHost.js';
import { useChatHandoffStore } from '#/store/useChatHandoffStore.js';
import { resetDockStoreForTest, useDockStore } from '#/store/useDockStore.js';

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
    return useDockStore.getState().panels.chat;
}

beforeEach(() => {
    vi.spyOn(document.documentElement, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 1440, 0));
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
    chunkState.loaded = false;
    useChatHandoffStore.setState({ handoff: null });
    resetDockStoreForTest();
});

describe('ChatMiniPanelHost', () => {
    describe('Floating Dock slot registration', () => {
        test('registers the AI slot without loading the panel chunk until needed', () => {
            renderHost();

            expect(useDockStore.getState().availableSlots.chat).toBe(true);
            expect(useDockStore.getState().chatWarmUp).not.toBeNull();
            expect(isPanelMounted()).toBe(false);
            expect(chunkState.loaded).toBe(false);
        });

        test('warms up the panel chunk when the registered warm-up callback runs', async () => {
            renderHost();

            await act(async () => {
                useDockStore.getState().chatWarmUp?.();
            });

            expect(chunkState.loaded).toBe(true);
            expect(isPanelMounted()).toBe(false);
            expect(chatState()).toBe('closed');
        });

        test('mounts the panel when opened and keeps it mounted when minimized', () => {
            renderHost();
            openWindow();

            expect(chatState()).toBe('expanded');
            expect(isPanelMounted()).toBe(true);
            expect(panelProps.current?.placement.type).toBe('panel');

            act(() => panelProps.current?.onMinimize());
            expect(chatState()).toBe('minimized');
            expect(isPanelMounted()).toBe(true);
            expect(panelProps.current?.placement.type).toBe('minimized');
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
        ])('does not register the slot %s', (_label, arrange) => {
            arrange();
            renderHost();

            expect(useDockStore.getState().availableSlots.chat).toBe(false);
            expect(useDockStore.getState().chatWarmUp).toBeNull();
        });

        test('registers the slot on /chatter and /events', () => {
            pathnameState.initial = '/chatter';
            const { unmount } = renderHost();
            expect(useDockStore.getState().availableSlots.chat).toBe(true);
            unmount();

            pathnameState.initial = '/events';
            renderHost();
            expect(useDockStore.getState().availableSlots.chat).toBe(true);
        });

        test('clears slot registration when the host unmounts', () => {
            const { unmount } = renderHost();
            unmount();

            expect(useDockStore.getState().availableSlots.chat).toBe(false);
            expect(useDockStore.getState().chatWarmUp).toBeNull();
        });
    });

    test('hands the window stable callbacks', () => {
        renderHost();
        openWindow();
        const first = panelProps.current;

        act(() => panelProps.current?.onMinimize());

        expect(panelProps.current?.onMinimize).toBe(first?.onMinimize);
        expect(panelProps.current?.onOpenFullChat).toBe(first?.onOpenFullChat);
    });

    describe('tears the window down automatically on disallowed transitions', () => {
        test('closes on the full chat and restores slot on /home', () => {
            renderHost();
            openWindow();

            act(() => pathnameState.set('/en/chat/abc'));
            expect(chatState()).toBe('closed');
            expect(isPanelMounted()).toBe(false);
            expect(useDockStore.getState().availableSlots.chat).toBe(false);

            act(() => pathnameState.set('/home'));
            expect(useDockStore.getState().availableSlots.chat).toBe(true);
        });

        test('closes when viewport drops below the breakpoint', () => {
            renderHost();
            openWindow();

            act(() => viewportState.set(false));
            expect(chatState()).toBe('closed');
            expect(useDockStore.getState().availableSlots.chat).toBe(false);

            act(() => viewportState.set(true));
            expect(useDockStore.getState().availableSlots.chat).toBe(true);
            expect(isPanelMounted()).toBe(false);
        });

        test('closes on a page that cannot host floating windows', () => {
            renderHost();
            openWindow();

            canHostState.current = false;
            act(() => pathnameState.set('/signup'));

            expect(chatState()).toBe('closed');
            expect(useDockStore.getState().availableSlots.chat).toBe(false);
        });

        test('closes on a campaign event page', () => {
            renderHost();
            openWindow();

            act(() => pathnameState.set('/event/cs2'));
            expect(chatState()).toBe('closed');
            expect(useDockStore.getState().availableSlots.chat).toBe(false);
        });

        test('closes when the account signs out or loses AI access', () => {
            renderHost();
            openWindow();

            act(() => accessState.set(false));
            expect(chatState()).toBe('closed');
            expect(isPanelMounted()).toBe(false);
        });

        test('closes when switching Firefly account UID', () => {
            renderHost();
            openWindow();

            act(() => uidState.set('uid-2'));
            expect(chatState()).toBe('closed');
            expect(isPanelMounted()).toBe(false);
            expect(useDockStore.getState().availableSlots.chat).toBe(true);
        });

        test('closes when the host unmounts', () => {
            const { unmount } = renderHost();
            openWindow();

            unmount();
            expect(chatState()).toBe('closed');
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

        test('is dropped on viewport shrink, non-host route, campaign page, or lost access', () => {
            openWithHandoff();
            act(() => viewportState.set(false));
            expect(pendingHandoff()).toBeNull();

            viewportState.current = true;
            cleanup();
            openWithHandoff();
            act(() => pathnameState.set('/event/cs2'));
            expect(pendingHandoff()).toBeNull();

            pathnameState.initial = '/post/farcaster/0x1';
            cleanup();
            openWithHandoff();
            act(() => accessState.set(false));
            expect(pendingHandoff()).toBeNull();
        });

        test('is kept when navigating to the full chat', () => {
            openWithHandoff();

            act(() => panelProps.current?.onOpenFullChat());
            act(() => pathnameState.set('/chat/abc'));

            expect(chatState()).toBe('closed');
            expect(pendingHandoff()).toEqual(handoff);
        });
    });
});
