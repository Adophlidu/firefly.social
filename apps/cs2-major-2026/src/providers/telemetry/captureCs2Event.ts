import { CS2_EVENT_ACTIVITY_URL } from '#/constants/cs2Config.js';
import { TelemetryProvider } from '#/providers/telemetry/index.js';
import { EventId } from '#/providers/types/Telemetry.js';
import { fetchFireflyAccountId } from '#/services/account/connection.js';

// Best-effort lookup, cached (failures included) until the signed-in account changes.
let accountIdPromise: Promise<string | undefined> | null = null;

function resolveAccountId() {
    accountIdPromise ??= fetchFireflyAccountId(AbortSignal.timeout(1500)).catch(() => undefined);
    return accountIdPromise;
}

/** Drops the cached id after a login change and, when signed in, fetches the new one right away. */
export function resetTelemetryAccountId(signedIn: boolean) {
    accountIdPromise = null;
    if (signedIn) void resolveAccountId();
}

async function withOptionalAccountId(): Promise<{ firefly_account_id?: string }> {
    const resolved = await resolveAccountId();
    return resolved ? { firefly_account_id: resolved } : {};
}

export async function captureJoinClick() {
    return TelemetryProvider.captureEventInSafe(EventId.EVENT_JOIN_CLICK, {
        activity: CS2_EVENT_ACTIVITY_URL,
        ...(await withOptionalAccountId()),
    });
}

export async function captureShareClick() {
    return TelemetryProvider.captureEventInSafe(EventId.EVENT_SHARE_CLICK, {
        activity: CS2_EVENT_ACTIVITY_URL,
        ...(await withOptionalAccountId()),
    });
}

/**
 * View Games navigates the parent shell, which tears this iframe down; the
 * caller waits a moment after this resolves so the GA hit is not cancelled.
 */
export async function captureRedirectClick() {
    return TelemetryProvider.captureEventInSafe(EventId.EVENT_REDIRECT_CLICK, {
        activity: CS2_EVENT_ACTIVITY_URL,
        ...(await withOptionalAccountId()),
    });
}

export async function capturePolymarketEventOpenSuccess(eventSlug: string) {
    return TelemetryProvider.captureEventInSafe(EventId.POLYMARKET_EVENT_OPEN_SUCCESS, {
        event_slug: eventSlug,
        source: 'exclusive event',
        ...(await withOptionalAccountId()),
    });
}
