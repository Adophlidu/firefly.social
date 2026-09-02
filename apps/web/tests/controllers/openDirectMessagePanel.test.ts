/// @vitest-environment jsdom

import { STATUS } from '@dimensiondev/enums';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const { envState } = vi.hoisted(() => ({ envState: { NEXT_PUBLIC_IFRAME_BRIDGE: 'enabled' } }));

vi.mock('@dimensiondev/envs/web', () => ({ envs: { external: envState } }));

import {
    type DirectMessagePanelTarget,
    OPEN_DIRECT_MESSAGE_PANEL_EVENT,
    openDirectMessagePanel,
} from '#/controllers/openDirectMessagePanel.js';

const target: DirectMessagePanelTarget = {
    targetUserId: '0x1234',
    name: 'Alice',
    handle: 'alice',
};

const realLocation = window.location;

function mockViewport(isDesktop: boolean) {
    Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        value: vi.fn().mockReturnValue({ matches: isDesktop }),
    });
}

/**
 * A stand-in for `window.location`: jsdom refuses the fallback's real navigation, and the point of
 * these cases is exactly which URL the controller sends the user to.
 */
function visit(url: string) {
    const { pathname, search } = new URL(url, 'https://firefly.social');
    const location = { pathname, search, href: '' };
    Object.defineProperty(window, 'location', { configurable: true, writable: true, value: location });
    return location;
}

function openWithListener() {
    const handleOpen = vi.fn();
    window.addEventListener(OPEN_DIRECT_MESSAGE_PANEL_EVENT, handleOpen);
    const result = openDirectMessagePanel(target);
    window.removeEventListener(OPEN_DIRECT_MESSAGE_PANEL_EVENT, handleOpen);
    return { handleOpen, result };
}

beforeEach(() => {
    mockViewport(true);
    envState.NEXT_PUBLIC_IFRAME_BRIDGE = STATUS.Enabled;
    visit('/profile/lens/alice');
});

afterEach(() => {
    Object.defineProperty(window, 'location', { configurable: true, writable: true, value: realLocation });
});

describe('openDirectMessagePanel', () => {
    test('opens the floating panel on desktop', () => {
        const location = visit('/profile/lens/alice');

        const { handleOpen, result } = openWithListener();

        expect(result).toBe(true);
        expect(handleOpen).toHaveBeenCalledOnce();
        expect((handleOpen.mock.calls[0]?.[0] as CustomEvent).detail).toEqual(target);
        expect(location.href).toBe('');
    });

    test('keeps the route-link fallback on mobile', () => {
        mockViewport(false);

        const { handleOpen, result } = openWithListener();

        expect(result).toBe(false);
        expect(handleOpen).not.toHaveBeenCalled();
    });

    // The panel's login / tip / toast calls all go over the iframe bridge, whose host end is only
    // mounted under these same conditions (app/layout-body.tsx). Opening it elsewhere would post
    // every request into a void, so the entry point falls back to the full page instead.
    describe('where the iframe bridge is never mounted', () => {
        test.each([
            ['the native app webview', '/profile/lens/alice?agent=firefly_app'],
            ['a frame route', '/frame/foo'],
            ['a whiteboard route', '/signup'],
            ['a locale-prefixed whiteboard route', '/zh-Hans/signup'],
        ])('sends the user to the full conversation from %s', (_label, url) => {
            const location = visit(url);

            const { handleOpen, result } = openWithListener();

            expect(result).toBe(false);
            expect(handleOpen).not.toHaveBeenCalled();
            expect(location.href).toBe('/messages?to=0x1234');
        });

        test('sends the user to the full conversation while the bridge is disabled', () => {
            envState.NEXT_PUBLIC_IFRAME_BRIDGE = STATUS.Disabled;
            const location = visit('/profile/lens/alice');

            const { handleOpen, result } = openWithListener();

            expect(result).toBe(false);
            expect(handleOpen).not.toHaveBeenCalled();
            expect(location.href).toBe('/messages?to=0x1234');
        });
    });
});
