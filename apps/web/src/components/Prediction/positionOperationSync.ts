import { POLYMARKET_POSITION_DUST_THRESHOLD } from '@dimensiondev/constants/static';
import { type PredictionPlatform, Source } from '@dimensiondev/enums';
import type { Pageable } from '@dimensiondev/utils/pageable';
import type { InfiniteData, QueryClient } from '@tanstack/react-query';
import { isObject } from 'lodash-es';

import type { PredictionPositionDataForUI } from '#/types/prediction.js';

/** Identifies the sold position inside a positions cache. Mirrors the wallet's PositionMatcher. */
export interface SoldPositionMatcher {
    conditionId: string;
    tokenId?: string;
    outcomeLabel?: string;
}

/** Parsed wallet `position-operation` sell payload (FW-8150 extended form). */
export interface SellPayload {
    address: string;
    matcher: SoldPositionMatcher;
    sharesSold: number;
    /** The wallet's own full-sell verdict (fresh availableShares) — removes the row regardless of cached shares. */
    fullSell: boolean;
}

export type PositionQueryShape = 'infinite' | 'pageable';

export interface PositionQueryTarget {
    queryKey: readonly unknown[];
    shape: PositionQueryShape;
}

type PositionsPageable = Pageable<PredictionPositionDataForUI>;
type PositionsInfiniteData = InfiniteData<PositionsPageable>;

export const SOLD_POSITION_POLL_INTERVAL_MS = 3_000;
export const SOLD_POSITION_POLL_MAX_RETRIES = 5;

/** Float noise tolerance when comparing cached shares against the expected remainder. */
const CONVERGENCE_EPSILON = 1e-6;
/** Strictly below the shared dust threshold: an exact-0.1 remainder is still served by the backend. */
const DUST_REMOVAL_CEILING = POLYMARKET_POSITION_DUST_THRESHOLD - CONVERGENCE_EPSILON;

/** Query-key factories — the components' queries and the optimistic updates must target the same keys. */
export function getProfilePositionsQueryPrefix(address: string) {
    return ['bets', 'positions', address.toLowerCase()] as const;
}
export function getProfilePositionsQueryKey(
    address: string,
    scope: 'current' | 'closed',
    platform: PredictionPlatform,
) {
    return [...getProfilePositionsQueryPrefix(address), scope, platform] as const;
}
export function getEventPositionsQueryKeyPrefix(platform: PredictionPlatform, eventId: string) {
    return [Source.Prediction, 'user-current-positions', platform, eventId] as const;
}
export function getEventPositionsQueryKey(platform: PredictionPlatform, eventId: string, proxyAddress: string) {
    return [...getEventPositionsQueryKeyPrefix(platform, eventId), proxyAddress.toLowerCase()] as const;
}

/** Parse the wallet's `position-operation` sell payload; null for legacy / other-action / malformed payloads (callers fall back to a refetch). */
export function parseSellPayload(data: unknown): SellPayload | null {
    if (!isObject(data)) return null;
    const { action, address, conditionId, tokenId, outcomeLabel, shares, fullSell } = data as Record<string, unknown>;
    if (action !== 'sell') return null;
    if (typeof address !== 'string' || !address) return null;
    if (typeof conditionId !== 'string' || !conditionId) return null;
    if (tokenId !== undefined && typeof tokenId !== 'string') return null;
    if (outcomeLabel !== undefined && typeof outcomeLabel !== 'string') return null;
    if (typeof shares !== 'number' || !Number.isFinite(shares) || shares <= 0) return null;
    return {
        address,
        matcher: {
            conditionId,
            ...(tokenId ? { tokenId } : null),
            ...(outcomeLabel ? { outcomeLabel } : null),
        },
        sharesSold: shares,
        fullSell: fullSell === true,
    };
}

/** tokenId first; outcomeLabel / bare conditionId fallbacks only when the condition is unique. Mirrors the wallet's `positionMatches`. */
export function webPositionMatches(
    position: Pick<PredictionPositionDataForUI, 'conditionId' | 'tokenId' | 'vote_status'>,
    matcher: SoldPositionMatcher,
    isUniqueCondition: boolean,
): boolean {
    if (position.conditionId !== matcher.conditionId) return false;

    // Primary match: by tokenId
    if (matcher.tokenId && position.tokenId === matcher.tokenId) {
        return true;
    }

    // Fallback: by outcomeLabel (only for unique conditions)
    if (isUniqueCondition && matcher.outcomeLabel) {
        return position.vote_status.toLowerCase() === matcher.outcomeLabel.toLowerCase();
    }

    // If only conditionId is provided and it's unique, match
    if (isUniqueCondition && !matcher.tokenId && !matcher.outcomeLabel) {
        return true;
    }

    return false;
}

function isUniqueConditionInPositions(
    positions: ReadonlyArray<Pick<PredictionPositionDataForUI, 'conditionId'>>,
    conditionId: string,
): boolean {
    return positions.filter((x) => x.conditionId === conditionId).length === 1;
}

export interface SubtractSharesResult {
    positions: PredictionPositionDataForUI[];
    found: boolean;
    removed: boolean;
    /** Post-subtraction shares of the matched row, clamped at 0 (0 when not found). */
    remainingShares: number;
}

/**
 * Subtract sold shares from a list of position rows, dropping the row when its
 * shares reach zero or below. Untouched rows keep reference identity.
 */
export function subtractSharesFromPositions(
    positions: PredictionPositionDataForUI[],
    matcher: SoldPositionMatcher,
    sharesToSubtract: number,
    // Precomputed by callers whose uniqueness spans a wider list (all pages); per-list by default.
    isUniqueCondition: boolean = isUniqueConditionInPositions(positions, matcher.conditionId),
    // The wallet's full-sell verdict: remove the row regardless of cached shares.
    fullSell = false,
): SubtractSharesResult {
    let found = false;
    let removed = false;
    let remainingShares = 0;

    const next = positions
        .map((position) => {
            if (!webPositionMatches(position, matcher, isUniqueCondition)) return position;

            found = true;
            const nextShares = (position.shares ?? 0) - sharesToSubtract;
            if (fullSell || nextShares < DUST_REMOVAL_CEILING) {
                removed = true;
                return null;
            }
            remainingShares = nextShares;
            return {
                ...position,
                shares: nextShares,
                // Keep the rendered value consistent with the new size; pnl/pnl_rate
                // recompute on the backend once it converges.
                ...(Number.isFinite(position.current_value)
                    ? { current_value: nextShares * (position.cur_price || 0) }
                    : null),
            };
        })
        .filter((x): x is PredictionPositionDataForUI => x !== null);

    return { positions: next, found, removed, remainingShares };
}

function getCachedPositions(data: unknown, shape: PositionQueryShape): PredictionPositionDataForUI[] {
    if (shape === 'infinite') {
        const infinite = data as PositionsInfiniteData | undefined;
        return (infinite?.pages ?? []).flatMap((page) => page?.data ?? []);
    }
    const pageable = data as PositionsPageable | undefined;
    return pageable?.data ?? [];
}

export interface ApplyOptimisticSellResult {
    found: boolean;
    removed: boolean;
    /** Shares left on the matched row after subtraction (0 when removed or not found). */
    remainingShares: number;
}

/** Subtract on the raw pre-`select` cache entry, cancelling in-flight refetches first; `select` observers re-run automatically. */
export function applyOptimisticSell(
    queryClient: QueryClient,
    params: {
        queryKey: readonly unknown[];
        shape: PositionQueryShape;
        matcher: SoldPositionMatcher;
        sharesSold: number;
        fullSell?: boolean;
    },
): ApplyOptimisticSellResult {
    void queryClient.cancelQueries({ queryKey: params.queryKey, exact: true });
    const result: ApplyOptimisticSellResult = { found: false, removed: false, remainingShares: 0 };

    if (params.shape === 'infinite') {
        queryClient.setQueryData<PositionsInfiniteData>(params.queryKey, (old) => {
            if (!old) return old;
            // Uniqueness over the flattened list, so other pages can't make an outcomeLabel match ambiguous.
            const flattened = old.pages.flatMap((page) => page?.data ?? []);
            const isUniqueCondition = isUniqueConditionInPositions(flattened, params.matcher.conditionId);
            let touched = false;
            const pages = old.pages.map((page) => {
                if (!page?.data?.length) return page;
                const subtraction = subtractSharesFromPositions(
                    page.data,
                    params.matcher,
                    params.sharesSold,
                    isUniqueCondition,
                    params.fullSell,
                );
                if (!subtraction.found) return page;
                touched = true;
                result.found = true;
                result.removed ||= subtraction.removed;
                result.remainingShares = subtraction.remainingShares;
                return { ...page, data: subtraction.positions };
            });
            return touched ? { ...old, pages } : old;
        });
    } else {
        queryClient.setQueryData<PositionsPageable>(params.queryKey, (old) => {
            if (!old) return old;
            const subtraction = subtractSharesFromPositions(
                old.data ?? [],
                params.matcher,
                params.sharesSold,
                undefined,
                params.fullSell,
            );
            if (!subtraction.found) return old;
            result.found = true;
            result.removed ||= subtraction.removed;
            result.remainingShares = subtraction.remainingShares;
            return { ...old, data: subtraction.positions };
        });
    }

    return result;
}

function isConverged(
    queryClient: QueryClient,
    params: {
        queryKey: readonly unknown[];
        shape: PositionQueryShape;
        matcher: SoldPositionMatcher;
        expectedRemainingShares: number;
    },
): boolean {
    const positions = getCachedPositions(queryClient.getQueryData(params.queryKey), params.shape);
    const isUniqueCondition = isUniqueConditionInPositions(positions, params.matcher.conditionId);
    const row = positions.find((position) => webPositionMatches(position, params.matcher, isUniqueCondition));
    if (!row) return true;
    return row.shares <= params.expectedRemainingShares + CONVERGENCE_EPSILON;
}

export type CancelPoll = () => void;

/**
 * Refetch until the row is gone or drops to the expected remainder. Re-applies the
 * optimistic subtraction after each lagging refetch — skipped for partial sells on
 * targets whose row was not cached at sell time (no pre-sell baseline → subtracting
 * from fresh backend data would over-subtract); a full sell always re-applies
 * (removal is idempotent). Keeps the optimistic state when retries run out;
 * cancelling never rolls it back.
 */
export function pollSoldPositionUntilConverged(
    queryClient: QueryClient,
    params: {
        queryKey: readonly unknown[];
        shape: PositionQueryShape;
        matcher: SoldPositionMatcher;
        sharesSold: number;
        expectedRemainingShares: number;
        fullSell?: boolean;
        /** false → refetch-only cycles (target had no cached row at sell time). */
        reapplyOptimistic?: boolean;
        intervalMs?: number;
        maxRetries?: number;
    },
): CancelPoll {
    const intervalMs = params.intervalMs ?? SOLD_POSITION_POLL_INTERVAL_MS;
    const maxRetries = params.maxRetries ?? SOLD_POSITION_POLL_MAX_RETRIES;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const run = async (retriesLeft: number) => {
        try {
            // type: 'all' refetches every loaded page of the infinite query, ignoring staleTime.
            await queryClient.refetchQueries({ queryKey: params.queryKey, exact: true, type: 'all' });
        } catch {
            // Keep the optimistic state; the convergence check below decides whether to retry.
        }

        if (cancelled) return;
        if (isConverged(queryClient, params)) return;
        if (params.reapplyOptimistic !== false) applyOptimisticSell(queryClient, params);
        if (retriesLeft <= 0) return;
        timer = setTimeout(() => void run(retriesLeft - 1), intervalMs);
    };

    void run(maxRetries);
    return () => {
        cancelled = true;
        if (timer !== undefined) clearTimeout(timer);
    };
}

/** Optimistic subtraction + per-target polling; secondary keys (closed list) get a one-shot refetch only. */
export function syncSoldPositionToQueries(
    queryClient: QueryClient,
    params: {
        targets: readonly PositionQueryTarget[];
        secondaryRefetchKeys?: ReadonlyArray<readonly unknown[]>;
        matcher: SoldPositionMatcher;
        sharesSold: number;
        fullSell?: boolean;
    },
): CancelPoll {
    const cancels = params.targets.map((target) => {
        const { found, remainingShares } = applyOptimisticSell(queryClient, {
            queryKey: target.queryKey,
            shape: target.shape,
            matcher: params.matcher,
            sharesSold: params.sharesSold,
            fullSell: params.fullSell,
        });
        return pollSoldPositionUntilConverged(queryClient, {
            queryKey: target.queryKey,
            shape: target.shape,
            matcher: params.matcher,
            sharesSold: params.sharesSold,
            expectedRemainingShares: found ? remainingShares : 0,
            fullSell: params.fullSell,
            // Without a cached row there is no pre-sell baseline — refetch only,
            // except for full sells, whose removal is idempotent (and whose row may
            // already be gone from an earlier sell in the same chain).
            reapplyOptimistic: found || Boolean(params.fullSell),
        });
    });

    for (const queryKey of params.secondaryRefetchKeys ?? []) {
        void queryClient.refetchQueries({ queryKey, type: 'all' }).catch(() => {});
    }

    return () => cancels.forEach((cancel) => cancel());
}
