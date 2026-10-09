export interface RecipientPreflight {
    /** Social rows carry no address yet and wait on profileinfo. */
    needsWalletLookup: boolean;
    isPending: boolean;
    isError: boolean;
    hasWallet?: boolean;
}

/**
 * A search row is shown when it already has an address, profileinfo confirms a
 * wallet, or that lookup failed. It stays hidden while the lookup is in flight
 * or has confirmed there is no wallet on this network.
 */
export function isRecipientRowVisible(preflight: RecipientPreflight): boolean {
    if (!preflight.needsWalletLookup || preflight.isError) return true;
    return !preflight.isPending && preflight.hasWallet === true;
}

/** Indexes to render, plus whether any lookup is still in flight. */
export function summarizeRecipientPreflight(preflights: readonly RecipientPreflight[]) {
    return {
        visibleIndexes: preflights.flatMap((preflight, index) => (isRecipientRowVisible(preflight) ? [index] : [])),
        isPending: preflights.some(
            (preflight) => preflight.needsWalletLookup && preflight.isPending && !preflight.isError,
        ),
    };
}
