/// @vitest-environment jsdom

import { STATUS } from '@dimensiondev/enums';
import { afterEach, describe, expect, test, vi } from 'vitest';

const { envState } = vi.hoisted(() => ({ envState: { NEXT_PUBLIC_IFRAME_BRIDGE: 'enabled' } }));

vi.mock('@dimensiondev/envs/web', () => ({ envs: { external: envState } }));

import { canHostFloatingWindow } from '#/helpers/canHostFloatingWindow.js';

const realLocation = window.location;

function visit(url: string) {
    const { pathname, search } = new URL(url, 'https://firefly.social');
    Object.defineProperty(window, 'location', { configurable: true, writable: true, value: { pathname, search } });
}

afterEach(() => {
    Object.defineProperty(window, 'location', { configurable: true, writable: true, value: realLocation });
    envState.NEXT_PUBLIC_IFRAME_BRIDGE = STATUS.Enabled;
});

describe('canHostFloatingWindow', () => {
    test('allows a regular page with the bridge enabled', () => {
        visit('/post/farcaster/0x1');
        expect(canHostFloatingWindow()).toBe(true);
    });

    test('refuses while the iframe bridge is disabled', () => {
        envState.NEXT_PUBLIC_IFRAME_BRIDGE = STATUS.Disabled;
        visit('/post/farcaster/0x1');
        expect(canHostFloatingWindow()).toBe(false);
    });

    test.each([
        ['the native app webview', '/post/farcaster/0x1?agent=firefly_app'],
        ['a frame route', '/frame/foo'],
        ['a whiteboard route', '/signup'],
        ['a locale-prefixed whiteboard route', '/zh-Hans/signup'],
    ])('refuses %s', (_label, url) => {
        visit(url);
        expect(canHostFloatingWindow()).toBe(false);
    });
});
