import { createTelemetryAccountId } from '@dimensiondev/campaign/observability/telemetry';

import { fetchFireflyAccountId } from '#/configs/campaign.js';
import { CS2_EVENT_ACTIVITY_URL } from '#/constants/cs2Config.js';
import { TelemetryProvider } from '#/providers/telemetry/index.js';
import { EventId } from '#/providers/types/Telemetry.js';

const telemetryAccountId = createTelemetryAccountId(fetchFireflyAccountId);

/**
 * Drops the cached id after a login change. Signed in, the new id is fetched right away so a
 * click event never waits on the network.
 */
export const resetTelemetryAccountId = telemetryAccountId.reset;

export async function captureJoinClick() {
    return TelemetryProvider.captureEventInSafe(EventId.EVENT_JOIN_CLICK, {
        activity: CS2_EVENT_ACTIVITY_URL,
        ...(await telemetryAccountId.withAccountId()),
    });
}

export async function captureShareClick() {
    return TelemetryProvider.captureEventInSafe(EventId.EVENT_SHARE_CLICK, {
        activity: CS2_EVENT_ACTIVITY_URL,
        ...(await telemetryAccountId.withAccountId()),
    });
}

/**
 * View Games navigates the parent shell, which tears this iframe down; the
 * caller waits a moment after this resolves so the GA hit is not cancelled.
 */
export async function captureRedirectClick() {
    return TelemetryProvider.captureEventInSafe(EventId.EVENT_REDIRECT_CLICK, {
        activity: CS2_EVENT_ACTIVITY_URL,
        ...(await telemetryAccountId.withAccountId()),
    });
}

export async function capturePolymarketEventOpenSuccess(eventSlug: string) {
    return TelemetryProvider.captureEventInSafe(EventId.POLYMARKET_EVENT_OPEN_SUCCESS, {
        event_slug: eventSlug,
        source: 'exclusive event',
        ...(await telemetryAccountId.withAccountId()),
    });
}
