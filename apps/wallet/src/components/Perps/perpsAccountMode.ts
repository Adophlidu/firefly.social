import type { PerpsAbstractionMode } from '@dimensiondev/perps-core';

export type PerpsAccountModeRequirement =
    | 'loading'
    | 'allowed'
    | 'needs-funding'
    | 'auto-switch'
    | 'needs-confirmation';

export function getPerpsAccountModeRequirement(
    mode: PerpsAbstractionMode,
    isFunded: boolean,
): PerpsAccountModeRequirement {
    if (!mode) return 'loading';
    if (mode === 'UNIFIED_ACCOUNT') return 'allowed';
    if (mode === 'DEFAULT') return isFunded ? 'auto-switch' : 'needs-funding';
    return 'needs-confirmation';
}

/** Balances only decide funding and the automatic switch, which apply to default accounts alone. */
export function needsPerpsBalances(mode: PerpsAbstractionMode): boolean {
    return mode === 'DEFAULT';
}

/**
 * Whether a blocking state (not unified, unfunded, builder fee not approved) comes from a stale cache
 * entry that has not been refreshed since the guard mounted. Those states only ever flip to the
 * passing side for our users, so a passing cached value is safe to show, but a blocking one may be
 * outdated (prefetched before a deposit, or approved in the app) and should wait for the refresh.
 * `isFetchedAfterMount` keeps the 3 s balance polling from flashing the loader afterwards.
 */
export function isAwaitingFreshPerpsState(
    blocking: boolean,
    query: { isStale: boolean; isFetchedAfterMount: boolean },
): boolean {
    return blocking && query.isStale && !query.isFetchedAfterMount;
}
