import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { goBack } from '#/bridge/goBack.js';

const bridges = vi.hoisted(() => ({
    native: { supported: false },
    iframe: { request: vi.fn() },
    embedded: false,
    requestNativeBridge: vi.fn(),
}));

vi.mock('@dimensiondev/native-bridge', () => ({
    nativeBridgeProvider: bridges.native,
    SupportedMethod: { BACK: 'back' },
}));
vi.mock('@dimensiondev/iframe-bridge', () => ({
    iframeBridgeProvider: bridges.iframe,
    IframeBridgeMethod: { NAVIGATE: 'navigate' },
}));
vi.mock('#/bridge/isEmbedded.js', () => ({ isEmbedded: () => bridges.embedded }));
vi.mock('#/bridge/requestNativeBridge.js', () => ({ requestNativeBridge: bridges.requestNativeBridge }));

const ownBack = vi.fn();
const hostBack = vi.fn();

function stubHost(host: object) {
    bridges.embedded = true;
    vi.stubGlobal('window', { history: { back: ownBack }, parent: { history: { back: hostBack }, ...host } });
}

beforeEach(() => {
    bridges.native.supported = false;
    bridges.embedded = false;
    bridges.requestNativeBridge.mockResolvedValue(undefined);
    vi.stubGlobal('window', { history: { back: ownBack } });
});

afterEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
});

describe('goBack', () => {
    it('asks the native app to go back', async () => {
        bridges.native.supported = true;
        await goBack();
        expect(bridges.requestNativeBridge).toHaveBeenCalledWith('back', {});
        expect(ownBack).not.toHaveBeenCalled();
    });

    it('falls back to the page history when the native call fails', async () => {
        bridges.native.supported = true;
        bridges.requestNativeBridge.mockRejectedValue(new Error('timeout'));
        await goBack();
        expect(ownBack).toHaveBeenCalledOnce();
    });

    it.each([{ navigation: { canGoBack: true } }, {}])('goes back in the host page (%o)', async (host) => {
        stubHost(host);
        await goBack();
        expect(hostBack).toHaveBeenCalledOnce();
        expect(bridges.iframe.request).not.toHaveBeenCalled();
    });

    it('opens the home page when the host has nothing to go back to', async () => {
        stubHost({ navigation: { canGoBack: false } });
        await goBack();
        expect(hostBack).not.toHaveBeenCalled();
        expect(bridges.iframe.request).toHaveBeenCalledWith('navigate', { path: '/' });
    });

    it('uses its own history in a standalone browser', async () => {
        await goBack();
        expect(ownBack).toHaveBeenCalledOnce();
    });
});
