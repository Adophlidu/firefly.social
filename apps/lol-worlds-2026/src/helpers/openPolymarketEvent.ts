import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { nativeBridgeProvider, SupportedMethod } from '@dimensiondev/native-bridge';

import { requestNativeBridge } from '#/helpers/requestNativeBridge.js';

const FIREFLY_ORIGIN = 'https://firefly.social';

export function getPolymarketEventDetailPath(eventSlug: string): string {
    const slug = eventSlug.trim();
    return `/polymarket/event/${encodeURIComponent(slug)}`;
}

export function getPolymarketEventDetailUrl(eventSlug: string): string {
    return `${FIREFLY_ORIGIN}${getPolymarketEventDetailPath(eventSlug)}`;
}

/** In-app prediction profile — mirrors web RouteResolver.betsProfile (platform=polymarket). */
export function getPolymarketProfilePath(address: string): string {
    const trimmed = address.trim();
    return `/polymarket/profile/${encodeURIComponent(trimmed)}`;
}

export function getPolymarketProfileUrl(address: string): string {
    return `${FIREFLY_ORIGIN}${getPolymarketProfilePath(address)}`;
}

/** Opens a participant's prediction profile (native tab or iframe navigate). */
export async function openPolymarketProfileDetail(address: string): Promise<void> {
    const trimmed = address.trim();
    if (!trimmed) throw new Error('PROFILE_ADDRESS_REQUIRED');

    if (!nativeBridgeProvider.supported && !iframeBridgeProvider.supported) {
        throw new Error('BRIDGE_NOT_SUPPORTED');
    }

    if (nativeBridgeProvider.supported) {
        await requestNativeBridge(SupportedMethod.OPEN_URL, {
            url: getPolymarketProfileUrl(trimmed),
        });
        return;
    }

    await iframeBridgeProvider.request(IframeBridgeMethod.NAVIGATE, {
        path: getPolymarketProfilePath(trimmed),
    });
}

/** Opens a match/event detail page (native tab or iframe navigate). */
export async function openPolymarketEventDetail(eventSlug: string): Promise<void> {
    const slug = eventSlug.trim();
    if (!slug) throw new Error('EVENT_SLUG_REQUIRED');

    if (!nativeBridgeProvider.supported && !iframeBridgeProvider.supported) {
        throw new Error('BRIDGE_NOT_SUPPORTED');
    }

    if (nativeBridgeProvider.supported) {
        await requestNativeBridge(SupportedMethod.OPEN_URL, {
            url: getPolymarketEventDetailUrl(slug),
        });
        return;
    }

    await iframeBridgeProvider.request(IframeBridgeMethod.NAVIGATE, {
        path: getPolymarketEventDetailPath(slug),
    });
}
