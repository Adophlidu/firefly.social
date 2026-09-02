/// @vitest-environment jsdom

import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { FIREFLY_WALLET_IFRAME_ID } from '#/constants/fireflyWallet.js';

/**
 * Which frame an unaddressed bridge request reaches.
 *
 * The host page can hold several same-origin iframes at once — since the DM panel became an
 * embed, an id-less one mounted above the wallet — and the bridge's fallback used to take the
 * first in DOM order. That silently swallowed the wallet's fire-and-forget calls and hung its
 * RPCs, so this pins the resolution order down. (The suite lives here rather than in
 * packages/iframe-bridge, which carries no test runner of its own.)
 */
function mountIframe(id?: string) {
    const iframe = document.createElement('iframe');
    if (id) iframe.id = id;
    document.body.append(iframe);
    const postMessage = vi.fn();
    if (iframe.contentWindow) vi.spyOn(iframe.contentWindow, 'postMessage').mockImplementation(postMessage);
    return { iframe, postMessage };
}

afterEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
});

describe('iframe bridge targeting', () => {
    test('reaches the identified wallet frame even when an id-less frame is mounted first', async () => {
        const dm = mountIframe();
        const wallet = mountIframe(FIREFLY_WALLET_IFRAME_ID);

        await iframeBridgeProvider.request(IframeBridgeMethod.FIREFLY_WALLET_VISIBILITY, { visible: false });

        expect(wallet.postMessage).toHaveBeenCalledOnce();
        expect(dm.postMessage).not.toHaveBeenCalled();
    });

    test('addresses the named frame when the caller names one', async () => {
        const dm = mountIframe();
        const wallet = mountIframe(FIREFLY_WALLET_IFRAME_ID);

        await iframeBridgeProvider.request(
            IframeBridgeMethod.FIREFLY_WALLET_VISIBILITY,
            { visible: true },
            { targetIframeId: FIREFLY_WALLET_IFRAME_ID },
        );

        expect(wallet.postMessage).toHaveBeenCalledOnce();
        expect(dm.postMessage).not.toHaveBeenCalled();
    });

    test('still falls back to the only frame on the page when it carries no id', async () => {
        const only = mountIframe();

        await iframeBridgeProvider.request(IframeBridgeMethod.FIREFLY_WALLET_VISIBILITY, { visible: false });

        expect(only.postMessage).toHaveBeenCalledOnce();
    });

    test('sends nothing when the named frame is absent', async () => {
        const dm = mountIframe();

        await iframeBridgeProvider.request(
            IframeBridgeMethod.FIREFLY_WALLET_VISIBILITY,
            { visible: false },
            { targetIframeId: FIREFLY_WALLET_IFRAME_ID },
        );

        expect(dm.postMessage).not.toHaveBeenCalled();
    });
});
