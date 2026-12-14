import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';

import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';

/** The Cards home of the host (apps/web). */
export const CARDS_HOME_PATH = '/cards';

/** The host's Card Detail page of a token. */
export function getCardDetailPath(tokenId: string) {
    return `${CARDS_HOME_PATH}/card/${encodeURIComponent(tokenId)}`;
}

/** Opens a same-origin host page in the main window; the wallet stays as it is. */
export function openCardsOnWeb(path: string) {
    void iframeBridgeProvider.request(IframeBridgeMethod.NAVIGATE, { path });
}

/** The Portfolio page's Explore button opens the host's Cards home; the tap is tracked here. */
export function trackCardsExploreClick() {
    captureWalletTelemetryEvent(WalletTelemetryEventId.CARDS_EXPLORE_CLICK, {});
}
