import { SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';
import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';

/** True when mounted inside a same-origin iframe (embedded via /firefly-hotpot-iframe). */
export function isEmbedded(): boolean {
    try {
        return window.self !== window.top;
    } catch {
        return true;
    }
}

/**
 * Ask the host to open its login flow when embedded; otherwise navigate to
 * firefly.social/login so the shared `firefly-state` session can be established.
 */
export function requestLogin() {
    if (isEmbedded()) {
        void iframeBridgeProvider.request(IframeBridgeMethod.LOGIN, { source: 'hotpot' });
        return;
    }
    window.location.assign(`${SITE_URL_OFFICIAL}/login`);
}
