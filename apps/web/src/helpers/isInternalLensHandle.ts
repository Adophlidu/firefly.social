import { SessionType } from '@dimensiondev/enums';

import { getSessionFromStorage } from '#/helpers/getSessionFromStorage.js';
import { matchesInternalLensHandle } from '#/helpers/resolveInternalLensHandle.js';

/**
 * True when `handle` is the signed-in Firefly user's auto-registered `ff-<uid>`
 * Lens account — now owned exclusively by the standalone Firefly Social Account
 * store (Source.FireflyLens), never `useLensProfileStore`. Used to purge/filter
 * stale entries left in `lens-state` from before the FW-8032 split — see
 * docs/adr/0003-standalone-firefly-lens-account.md. Tolerates the `.lens`
 * namespace suffix and `lens/` prefix.
 */
export function isInternalLensHandle(handle: string): boolean {
    const uid = getSessionFromStorage(SessionType.Firefly)?.payload?.uid;
    return matchesInternalLensHandle(handle, uid);
}
