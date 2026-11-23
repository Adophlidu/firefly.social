import { SourceInURL } from '@dimensiondev/enums';
import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { nativeBridgeProvider, SupportedMethod } from '@dimensiondev/native-bridge';

import { getFireflyWebOrigin } from '#/constants/fireflyApiUrl.js';
import { isEmbedded } from '#/helpers/isEmbedded.js';
import { requestNativeBridge } from '#/helpers/requestNativeBridge.js';

function eventDetailPath(eventSlug: string): string {
    return `/polymarket/event/${encodeURIComponent(eventSlug.trim())}`;
}

/** Opens a match's Polymarket event: native deeplink, host navigation in the embed, else a new tab. */
export async function openPolymarketEventDetail(eventSlug: string): Promise<void> {
    const path = eventDetailPath(eventSlug);

    if (nativeBridgeProvider.supported) {
        await requestNativeBridge(SupportedMethod.OPEN_URL, { url: `https://firefly.social${path}` });
        return;
    }

    if (isEmbedded()) {
        await iframeBridgeProvider.request(IframeBridgeMethod.NAVIGATE, { path });
        return;
    }

    window.open(`${getFireflyWebOrigin()}${path}`, '_blank', 'noopener,noreferrer');
}

/** Opens a predictor's Firefly X profile in a new tab, like Hotpot; native has no tabs, so it opens the URL in the app. */
export async function openXProfile(handle: string): Promise<void> {
    const path = `/profile/${SourceInURL.X}/${encodeURIComponent(handle.trim())}`;

    if (nativeBridgeProvider.supported) {
        await requestNativeBridge(SupportedMethod.OPEN_URL, { url: `https://firefly.social${path}` });
        return;
    }

    window.open(`${getFireflyWebOrigin()}${path}`, '_blank', 'noopener,noreferrer');
}
