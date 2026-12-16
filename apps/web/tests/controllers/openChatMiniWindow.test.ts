/// @vitest-environment jsdom

import { STATUS } from '@dimensiondev/enums';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const { envState } = vi.hoisted(() => ({ envState: { NEXT_PUBLIC_IFRAME_BRIDGE: 'enabled' } }));

vi.mock('@dimensiondev/envs/web', () => ({ envs: { external: envState } }));

import { openChatMiniWindow } from '#/controllers/openChatMiniWindow.js';
import { useChatHandoffStore } from '#/store/useChatHandoffStore.js';
import { resetDockStoreForTest, useDockStore } from '#/store/useDockStore.js';

const handoff = { tool: { name: '@firefly/social-post', payload: {} }, prompt: 'Summarize', autoSend: true };
const realLocation = window.location;

function mockViewport(isDesktop: boolean) {
    Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        value: vi.fn().mockReturnValue({ matches: isDesktop }),
    });
}

function visit(url: string) {
    const { pathname, search } = new URL(url, 'https://firefly.social');
    Object.defineProperty(window, 'location', {
        configurable: true,
        writable: true,
        value: { pathname, search, href: '' },
    });
}

function expectUntouched() {
    expect(useChatHandoffStore.getState().handoff).toBeNull();
    expect(useDockStore.getState().panels.chat).toBe('closed');
}

beforeEach(() => {
    vi.spyOn(document.documentElement, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 1440, 0));
    mockViewport(true);
    envState.NEXT_PUBLIC_IFRAME_BRIDGE = STATUS.Enabled;
    visit('/post/farcaster/0x1');
});

afterEach(() => {
    Object.defineProperty(window, 'location', { configurable: true, writable: true, value: realLocation });
    useChatHandoffStore.setState({ handoff: null });
    resetDockStoreForTest();
});

describe('openChatMiniWindow without a handoff (the dock launcher)', () => {
    test('opens a closed window on a blank chat', () => {
        expect(openChatMiniWindow()).toBe(true);

        expect(useDockStore.getState().panels.chat).toBe('expanded');
        expect(useChatHandoffStore.getState().handoff).toBeNull();
    });

    test('restores a minimized conversation without a handoff', () => {
        useDockStore.setState({
            panels: { wallet: 'closed', dm: 'closed', chat: 'minimized', groupChat: 'closed' },
            expandedOrder: [],
        });

        expect(openChatMiniWindow()).toBe(true);

        expect(useDockStore.getState().panels.chat).toBe('expanded');
        expect(useChatHandoffStore.getState().handoff).toBeNull();
    });

    test('leaves an expanded window and its pending handoff alone', () => {
        useDockStore.setState({
            panels: { wallet: 'closed', dm: 'expanded', chat: 'expanded', groupChat: 'closed' },
            expandedOrder: ['dm', 'chat'],
        });
        useChatHandoffStore.setState({ handoff });

        expect(openChatMiniWindow()).toBe(true);

        expect(useDockStore.getState().expandedOrder).toEqual(['dm', 'chat']);
        expect(useChatHandoffStore.getState().handoff).toBe(handoff);
    });

    test.each([
        ['below the floating-window breakpoint', () => mockViewport(false)],
        ['while the iframe bridge is disabled', () => (envState.NEXT_PUBLIC_IFRAME_BRIDGE = STATUS.Disabled)],
        ['on the full chat', () => visit('/zh-Hans/chat/abc')],
        ['on a campaign event page', () => visit('/event/cs2')],
        ['on a whiteboard route', () => visit('/signup')],
    ])('does nothing %s', (_label, arrange) => {
        arrange();

        expect(openChatMiniWindow()).toBe(false);
        expectUntouched();
    });
});

describe('openChatMiniWindow', () => {
    test('hands the pick to the docked window and expands it', () => {
        expect(openChatMiniWindow(handoff)).toBe(true);

        expect(useChatHandoffStore.getState().handoff).toBe(handoff);
        expect(useDockStore.getState().panels.chat).toBe('expanded');
    });

    test('expands a minimized window for a new pick', () => {
        useDockStore.setState({
            panels: { wallet: 'closed', dm: 'closed', chat: 'minimized', groupChat: 'closed' },
            expandedOrder: [],
        });

        expect(openChatMiniWindow(handoff)).toBe(true);

        expect(useDockStore.getState().panels.chat).toBe('expanded');
    });

    test('falls back below the floating-window breakpoint', () => {
        mockViewport(false);

        expect(openChatMiniWindow(handoff)).toBe(false);
        expectUntouched();
    });

    test('falls back while the iframe bridge is disabled', () => {
        envState.NEXT_PUBLIC_IFRAME_BRIDGE = STATUS.Disabled;

        expect(openChatMiniWindow(handoff)).toBe(false);
        expectUntouched();
    });

    test.each([
        ['the native app webview', '/post/farcaster/0x1?agent=firefly_app'],
        ['a frame route', '/frame/foo'],
        ['a whiteboard route', '/signup'],
        ['the full chat', '/chat'],
        ['a campaign event page', '/event/cs2'],
        ['the Firefly is BACK notice', '/event/firefly-is-back'],
        ['a locale-prefixed campaign event page', '/zh-Hans/event/lol-worlds'],
        ['a thread on the full chat', '/chat/abc'],
        ['a locale-prefixed full chat', '/zh-Hans/chat'],
        ['a locale-prefixed thread on the full chat', '/zh-Hans/chat/abc'],
    ])('falls back on %s', (_label, url) => {
        visit(url);

        expect(openChatMiniWindow(handoff)).toBe(false);
        expectUntouched();
    });
});
