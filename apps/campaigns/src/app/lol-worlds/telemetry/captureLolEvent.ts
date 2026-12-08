import { createTelemetryAccountId } from '@dimensiondev/campaign/observability/telemetry';

import { fetchFireflyAccountId } from '#/app/lol-worlds/campaign.js';
import { LOL_EVENT_ACTIVITY_URL } from '#/app/lol-worlds/constants/lolConfig.js';
import { EventId } from '#/app/lol-worlds/telemetry/events.js';
import { TelemetryProvider } from '#/app/lol-worlds/telemetry/index.js';

const telemetryAccountId = createTelemetryAccountId(fetchFireflyAccountId);

/**
 * Drops the cached id after a login change. Signed in, the new id is fetched right away so a
 * click event never waits on the network — a wait that would cost a later `window.open` its
 * user activation.
 */
export const resetTelemetryAccountId = telemetryAccountId.reset;

export async function captureJoinClick(options?: { firefly_account_id?: string }) {
    const account = await telemetryAccountId.withAccountId(options?.firefly_account_id);
    return TelemetryProvider.captureEventInSafe(EventId.EVENT_JOIN_CLICK, {
        activity: LOL_EVENT_ACTIVITY_URL,
        ...account,
    });
}

export async function captureJoinSuccess(initialDeposit: number, options?: { firefly_account_id?: string }) {
    const account = await telemetryAccountId.withAccountId(options?.firefly_account_id);
    return TelemetryProvider.captureEventInSafe(EventId.EVENT_JOIN_SUCCESS, {
        activity: LOL_EVENT_ACTIVITY_URL,
        initial_deposit: initialDeposit,
        ...account,
    });
}

export async function captureBetClick(eventSlug: string, outcome: number, live: boolean) {
    const account = await telemetryAccountId.withAccountId();
    return TelemetryProvider.captureEventInSafe(EventId.EVENT_MARKET_BET_CLICK, {
        activity: LOL_EVENT_ACTIVITY_URL,
        event_slug: eventSlug,
        outcome,
        live,
        ...account,
    });
}

export async function captureMarketViewClick(eventSlug: string, live: boolean) {
    const account = await telemetryAccountId.withAccountId();
    return TelemetryProvider.captureEventInSafe(EventId.EVENT_MARKET_VIEW_CLICK, {
        activity: LOL_EVENT_ACTIVITY_URL,
        event_slug: eventSlug,
        live,
        ...account,
    });
}

export async function captureProfileClick(address: string) {
    const account = await telemetryAccountId.withAccountId();
    return TelemetryProvider.captureEventInSafe(EventId.EVENT_PROFILE_CLICK, {
        activity: LOL_EVENT_ACTIVITY_URL,
        address,
        ...account,
    });
}

export async function captureClimbClick(source: 'dashboard' | 'leaderboard') {
    const account = await telemetryAccountId.withAccountId();
    return TelemetryProvider.captureEventInSafe(EventId.EVENT_CLIMB_CLICK, {
        activity: LOL_EVENT_ACTIVITY_URL,
        source,
        ...account,
    });
}

/**
 * Navigation-flavored events: the parent shell tears this iframe down on
 * navigate, so the caller must wait a short delay after this resolves before
 * navigating — otherwise the async GA hit is cancelled.
 */
export async function captureRedirectClick(target: string) {
    const account = await telemetryAccountId.withAccountId();
    return TelemetryProvider.captureEventInSafe(EventId.EVENT_REDIRECT_CLICK, {
        activity: LOL_EVENT_ACTIVITY_URL,
        target,
        ...account,
    });
}
