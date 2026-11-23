import { isEmbedded } from '@dimensiondev/campaign/bridge/isEmbedded';
import { requestNativeBridge } from '@dimensiondev/campaign/bridge/requestNativeBridge';
import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { nativeBridgeProvider, SupportedMethod } from '@dimensiondev/native-bridge';

import { getFireflyWebOrigin } from '#/configs/campaign.js';

function eventDetailPath(eventSlug: string): string {
    return `/polymarket/event/${encodeURIComponent(eventSlug.trim())}`;
}

/** Prediction sub-tab of a Firefly account's trades (`/profile/firefly/:uid/trades/predictions`). */
function fireflyProfilePredictionsPath(accountId: string): string {
    return `/profile/firefly/${encodeURIComponent(accountId.trim())}/trades/predictions`;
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

/**
 * Opens a predictor's prediction profile:
 *  - native app → the Polymarket profile deeplink (as lol-worlds-2026), else the web predictions tab
 *  - firefly.social embed → NAVIGATE to the predictions tab (stays in the shell)
 *  - standalone browser → the predictions tab in a new tab
 */
export async function openPredictorProfile(accountId: string, proxyAddress: string | null): Promise<void> {
    const path = fireflyProfilePredictionsPath(accountId);

    if (nativeBridgeProvider.supported) {
        const nativePath = proxyAddress ? `/polymarket/profile/${encodeURIComponent(proxyAddress)}` : path;
        await requestNativeBridge(SupportedMethod.OPEN_URL, { url: `https://firefly.social${nativePath}` });
        return;
    }

    if (isEmbedded()) {
        await iframeBridgeProvider.request(IframeBridgeMethod.NAVIGATE, { path });
        return;
    }

    window.open(`${getFireflyWebOrigin()}${path}`, '_blank', 'noopener,noreferrer');
}
