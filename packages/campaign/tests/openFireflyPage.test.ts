import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createOpenFireflyPage, openFireflyWallet } from '#/bridge/openFireflyPage.js';

const bridges = vi.hoisted(() => ({
    native: { supported: false },
    iframe: { supported: false, request: vi.fn() },
    embedded: false,
    requestNativeBridge: vi.fn(),
}));

vi.mock('@dimensiondev/native-bridge', () => ({
    nativeBridgeProvider: bridges.native,
    SupportedMethod: { OPEN_URL: 'openUrl' },
}));
vi.mock('@dimensiondev/iframe-bridge', () => ({
    iframeBridgeProvider: bridges.iframe,
    IframeBridgeMethod: { NAVIGATE: 'navigate', FIREFLY_WALLET_NAVIGATE: 'fireflyWalletNavigate' },
}));
vi.mock('#/bridge/isEmbedded.js', () => ({ isEmbedded: () => bridges.embedded }));
vi.mock('#/bridge/requestNativeBridge.js', () => ({ requestNativeBridge: bridges.requestNativeBridge }));

const open = vi.fn();
const openFireflyPage = createOpenFireflyPage(() => 'https://staging.firefly.social');

beforeEach(() => {
    bridges.native.supported = false;
    bridges.iframe.supported = false;
    bridges.embedded = false;
    vi.stubGlobal('window', { open });
});

afterEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
});

describe('openFireflyPage', () => {
    it('opens the production URL in the native app, using nativePath when given', async () => {
        bridges.native.supported = true;

        await openFireflyPage('/predictions/category/esports/cs2', { nativePath: '/polymarket/home?tab=esports' });
        await openFireflyPage('/polymarket/event/x');

        expect(bridges.requestNativeBridge.mock.calls).toEqual([
            ['openUrl', { url: 'https://firefly.social/polymarket/home?tab=esports' }],
            ['openUrl', { url: 'https://firefly.social/polymarket/event/x' }],
        ]);
    });

    it('asks the embedding firefly.social page to navigate', async () => {
        bridges.embedded = true;

        await openFireflyPage('/polymarket/event/x', { nativePath: '/ignored' });

        expect(bridges.iframe.request).toHaveBeenCalledWith('navigate', { path: '/polymarket/event/x' });
        expect(open).not.toHaveBeenCalled();
    });

    it('opens a new tab on the web origin in a standalone browser', async () => {
        await openFireflyPage('/polymarket/event/x');

        expect(open).toHaveBeenCalledWith(
            'https://staging.firefly.social/polymarket/event/x',
            '_blank',
            'noopener,noreferrer',
        );
    });
});

describe('openFireflyWallet', () => {
    it('opens the wallet panel and waits for its authorization', async () => {
        bridges.iframe.supported = true;

        await openFireflyWallet('/bet');

        expect(bridges.iframe.request).toHaveBeenCalledWith('fireflyWalletNavigate', {
            path: '/bet',
            waitForAuthorization: true,
        });
    });

    it('throws without an embedding host', async () => {
        await expect(openFireflyWallet('/bet')).rejects.toThrow('BRIDGE_NOT_SUPPORTED');
    });
});
