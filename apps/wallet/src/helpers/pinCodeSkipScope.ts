/**
 * Scoped PIN-code skip for in-wallet flows that already authenticated the user
 * (perps orders, deposits, swaps between the user's own wallets).
 *
 * A scope is a short-lived entry that the opening flow removes when it finishes;
 * the TTL is a backstop so a hung flow can never leave the PIN disabled. Requests
 * relayed from the host page never benefit from a scope: while one is in flight
 * every signature goes through the PIN check.
 */
export const PIN_CODE_SKIP_SCOPE_TTL_MS = 60_000;

const activeScopes = new Map<string, number>();
let hostRequestsInFlight = 0;

function pruneExpiredScopes(now: number) {
    for (const [scopeId, expiresAt] of activeScopes) {
        if (expiresAt <= now) activeScopes.delete(scopeId);
    }
}

/** Opens a skip scope and returns the function that closes it. */
export function beginPinCodeSkipScope(now = Date.now()): () => void {
    const scopeId = crypto.randomUUID();
    activeScopes.set(scopeId, now + PIN_CODE_SKIP_SCOPE_TTL_MS);
    return () => {
        activeScopes.delete(scopeId);
    };
}

/** Marks a host-relayed request as in flight and returns the function that clears it. */
export function beginHostRequest(): () => void {
    hostRequestsInFlight += 1;
    let ended = false;
    return () => {
        if (ended) return;
        ended = true;
        hostRequestsInFlight -= 1;
    };
}

export function isPinCodeSkipActive(now = Date.now()): boolean {
    if (hostRequestsInFlight > 0) return false;
    pruneExpiredScopes(now);
    return activeScopes.size > 0;
}
