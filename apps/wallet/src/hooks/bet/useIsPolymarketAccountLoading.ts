import { useRef } from 'react';

import { InvalidPolymarketAccountError } from '#/constants/error.js';

interface PolymarketAccountQueryState {
    isPending: boolean;
    error: unknown;
    errorUpdatedAt: number;
}

/**
 * Whether a page should wait for the predict account. A refetch puts a query with no data back in
 * `pending`, so a known "no account" holds through it; waiting would unmount an order form being
 * filled. A query reset (`errorUpdatedAt` back to 0) waits again, since the account may differ.
 */
export function useIsPolymarketAccountLoading({ isPending, error, errorUpdatedAt }: PolymarketAccountQueryState) {
    const hasNoAccountRef = useRef(false);
    if (!isPending || !errorUpdatedAt) hasNoAccountRef.current = error instanceof InvalidPolymarketAccountError;
    return isPending && !hasNoAccountRef.current;
}
