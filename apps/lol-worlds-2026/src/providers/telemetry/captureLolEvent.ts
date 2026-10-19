import { LOL_EVENT_ACTIVITY_URL } from '#/constants/lolConfig.js';
import { TelemetryProvider } from '#/providers/telemetry/index.js';
import { EventId } from '#/providers/types/Telemetry.js';
import { fetchFireflyAccountId } from '#/services/account/index.js';

const accountIdCache = new Map<string, string | undefined>();

/** Resolves + caches the firefly account id (best-effort, per token). */
async function withOptionalAccountId(firefly_account_id?: string): Promise<{ firefly_account_id?: string }> {
    if (firefly_account_id) return { firefly_account_id };
    if (!accountIdCache.has('id')) {
        try {
            // Best-effort lookup: never let a slow/failing API block the UX path —
            // the result is cached (including the failure) for later events.
            accountIdCache.set('id', await fetchFireflyAccountId(AbortSignal.timeout(1500)));
        } catch {
            accountIdCache.set('id', undefined);
        }
    }
    const resolved = accountIdCache.get('id');
    return resolved ? { firefly_account_id: resolved } : {};
}

export async function captureJoinClick(options?: { firefly_account_id?: string }) {
    const account = await withOptionalAccountId(options?.firefly_account_id);
    return TelemetryProvider.captureEventInSafe(EventId.EVENT_JOIN_CLICK, {
        activity: LOL_EVENT_ACTIVITY_URL,
        ...account,
    });
}

export async function captureJoinSuccess(initialDeposit: number, options?: { firefly_account_id?: string }) {
    const account = await withOptionalAccountId(options?.firefly_account_id);
    return TelemetryProvider.captureEventInSafe(EventId.EVENT_JOIN_SUCCESS, {
        activity: LOL_EVENT_ACTIVITY_URL,
        initial_deposit: initialDeposit,
        ...account,
    });
}

export async function captureBetClick(eventSlug: string, outcome: number, live: boolean) {
    const account = await withOptionalAccountId();
    return TelemetryProvider.captureEventInSafe(EventId.EVENT_MARKET_BET_CLICK, {
        activity: LOL_EVENT_ACTIVITY_URL,
        event_slug: eventSlug,
        outcome,
        live,
        ...account,
    });
}

export async function captureMarketViewClick(eventSlug: string, live: boolean) {
    const account = await withOptionalAccountId();
    return TelemetryProvider.captureEventInSafe(EventId.EVENT_MARKET_VIEW_CLICK, {
        activity: LOL_EVENT_ACTIVITY_URL,
        event_slug: eventSlug,
        live,
        ...account,
    });
}

export async function captureProfileClick(address: string) {
    const account = await withOptionalAccountId();
    return TelemetryProvider.captureEventInSafe(EventId.EVENT_PROFILE_CLICK, {
        activity: LOL_EVENT_ACTIVITY_URL,
        address,
        ...account,
    });
}

export async function captureClimbClick(source: 'dashboard' | 'floating_bar' | 'leaderboard') {
    const account = await withOptionalAccountId();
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
    const account = await withOptionalAccountId();
    return TelemetryProvider.captureEventInSafe(EventId.EVENT_REDIRECT_CLICK, {
        activity: LOL_EVENT_ACTIVITY_URL,
        target,
        ...account,
    });
}
