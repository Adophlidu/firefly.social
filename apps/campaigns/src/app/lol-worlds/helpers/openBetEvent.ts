import { isEmbedded } from '@dimensiondev/campaign/bridge/isEmbedded';
import { openFireflyWallet } from '@dimensiondev/campaign/bridge/openFireflyPage';
import { polymarketEventPath } from '@dimensiondev/campaign/polymarket/paths';
import { nativeBridgeProvider } from '@dimensiondev/native-bridge';

import { openFireflyPage } from '#/app/lol-worlds/campaign.js';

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
function createBetEventPath(eventIdOrSlug: string, query: BetEventQuery = {}): string {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
        if (value !== undefined && value !== null) params.set(key, String(value));
    }

    params.set('source', 'firefly');
    const search = params.toString();
    return `/bet/event/${encodeURIComponent(eventIdOrSlug)}${search ? `?${search}` : ''}`;
}

/**
 * Opens the bet page for a match outcome — the same FIREFLY_WALLET_NAVIGATE
 * flow as web's openPredictionPage, with the outcome preselected. Native apps
 * have no /wallet-iframe route (iOS would leave the app for Safari) and a
 * standalone browser cannot run the wallet bet page top-level, so both fall
 * back to the event detail; the preselected outcome query is dropped there.
 */
export async function openBetEventPage(slug: string, query: BetEventQuery = {}): Promise<void> {
    const eventPath = polymarketEventPath(slug);

    if (!nativeBridgeProvider.supported && isEmbedded()) {
        await openFireflyWallet(createBetEventPath(slug.trim(), query));
        return;
    }

    await openFireflyPage(eventPath);
}
