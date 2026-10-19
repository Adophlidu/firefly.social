import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { nativeBridgeProvider, SupportedMethod } from '@dimensiondev/native-bridge';

import { requestNativeBridge } from '#/helpers/requestNativeBridge.js';

const FIREFLY_ORIGIN = 'https://firefly.social';

export interface BetEventQuery {
    /** Moneyline outcome index (0 = home, 1 = away). */
    outcome?: number;
    side?: string;
    type?: 'limit' | 'market';
    limitPrice?: number;
    eventSlug?: string;
    conditionId?: string;
}

/** Mirrors apps/web createBetEventPath — the wallet bet-page deep-link path. */
export function createBetEventPath(eventIdOrSlug: string, query: BetEventQuery = {}): string {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
        if (value !== undefined && value !== null) params.set(key, String(value));
    }

    params.set('source', 'firefly');
    const search = params.toString();
    return `/bet/event/${encodeURIComponent(eventIdOrSlug)}${search ? `?${search}` : ''}`;
}

/**
 * Opens the wallet bet page for a match outcome — the same
 * FIREFLY_WALLET_NAVIGATE flow as web's openPredictionPage (native falls back
 * to OPEN_URL with the wallet-iframe document URL).
 */
export async function openBetEventPage(slug: string, query: BetEventQuery = {}): Promise<void> {
    const trimmed = slug.trim();
    if (!trimmed) throw new Error('EVENT_SLUG_REQUIRED');

    if (nativeBridgeProvider.supported) {
        await requestNativeBridge(SupportedMethod.OPEN_URL, {
            url: `${FIREFLY_ORIGIN}/wallet-iframe${createBetEventPath(trimmed, query)}`,
        });
        return;
    }

    if (!iframeBridgeProvider.supported) {
        throw new Error('BRIDGE_NOT_SUPPORTED');
    }

    await iframeBridgeProvider.request(IframeBridgeMethod.FIREFLY_WALLET_NAVIGATE, {
        path: createBetEventPath(trimmed, query),
    });
}
