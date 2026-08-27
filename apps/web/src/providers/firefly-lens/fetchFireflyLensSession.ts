import { logger } from '#/libs/Logger.js';
import { getLensAccount } from '#/providers/firefly/lens-account/getLensAccount.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import { buildFireflyLensSessionFromResponse } from '#/providers/firefly-lens/buildFireflyLensSessionFromResponse.js';
import type { FireflyLensSession } from '#/providers/firefly-lens/Session.js';

/**
 * Fetch the Firefly Social Account's live session from `GET /v2/lens_account/account`.
 * Returns `null` for every "no usable session right now" case — no record yet
 * (pre-backfill user), a record without tokens (backend credential refresh failed),
 * or a network error — none of these are errors worth surfacing to the user, since
 * this account is invisible to them. Callers should treat `null` as "retry later."
 */
export async function fetchFireflyLensSession(): Promise<FireflyLensSession | null> {
    // This endpoint is private even though the generic fetcher can fall back to
    // an anonymous request. Never probe it until a real Firefly session exists.
    if (!fireflySessionHolder.session) return null;

    try {
        const [record] = await getLensAccount();
        if (!record) return null;

        return buildFireflyLensSessionFromResponse(record);
    } catch (error) {
        logger.warn('Failed to fetch Firefly Lens account session.', error);
        return null;
    }
}
