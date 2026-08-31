import { QueryClient, type InfiniteData } from '@tanstack/react-query';
import { Source } from '@dimensiondev/enums';
import { createIndicator, createNextIndicator, createPageable, type Pageable } from '@dimensiondev/utils/pageable';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
    applyOptimisticSell,
    parseSellPayload,
    pollSoldPositionUntilConverged,
    subtractSharesFromPositions,
    syncSoldPositionToQueries,
    webPositionMatches,
    type SoldPositionMatcher,
} from '#/components/Prediction/positionOperationSync.js';
import type { PredictionPositionDataForUI } from '#/types/prediction.js';

const INDICATOR = createIndicator(undefined, '');

function makePosition(
    overrides: Partial<PredictionPositionDataForUI> & { conditionId: string },
): PredictionPositionDataForUI {
    const tokenId = overrides.tokenId ?? `token-${overrides.conditionId}`;
    return {
        Id: tokenId,
        vote_status: 'Yes',
        event_slugs: [],
        marketSlug: `market-${overrides.conditionId}`,
        shares: 10,
        avg_price: 0.5,
        cur_price: 0.6,
        pnl: 1,
        pnl_rate: 0.2,
        total_buy: 5,
        IsClaim: false,
        is_closed: false,
        tokenId,
        outcomeIndex: 0,
        ...overrides,
    };
}

const yesRow = makePosition({ conditionId: 'cond-1', tokenId: 'token-yes', vote_status: 'Yes' });
const noRow = makePosition({ conditionId: 'cond-1', tokenId: 'token-no', vote_status: 'No', shares: 5 });
const otherRow = makePosition({ conditionId: 'cond-2', tokenId: 'token-other' });

describe('webPositionMatches', () => {
    it('matches by tokenId first, even across outcomes of the same condition', () => {
        const matcher: SoldPositionMatcher = { conditionId: 'cond-1', tokenId: 'token-yes' };
        expect(webPositionMatches(yesRow, matcher, false)).toBe(true);
        expect(webPositionMatches(noRow, matcher, false)).toBe(false);
        // tokenId wins over a contradicting outcomeLabel
        expect(
            webPositionMatches(yesRow, { conditionId: 'cond-1', tokenId: 'token-yes', outcomeLabel: 'no' }, true),
        ).toBe(true);
    });

    it('falls back to outcomeLabel only when the condition is unique', () => {
        const matcher: SoldPositionMatcher = { conditionId: 'cond-1', outcomeLabel: 'YES' };
        expect(webPositionMatches(yesRow, matcher, true)).toBe(true); // case-insensitive
        expect(webPositionMatches(yesRow, matcher, false)).toBe(false); // ambiguous multi-outcome condition
    });

    it('matches conditionId-only when unique and never across conditions', () => {
        expect(webPositionMatches(yesRow, { conditionId: 'cond-1' }, true)).toBe(true);
        expect(webPositionMatches(yesRow, { conditionId: 'cond-1' }, false)).toBe(false);
        expect(webPositionMatches(yesRow, { conditionId: 'cond-x', tokenId: 'token-yes' }, true)).toBe(false);
    });
});

describe('subtractSharesFromPositions', () => {
    it('reduces shares on a partial sell and keeps the row', () => {
        const result = subtractSharesFromPositions([yesRow, noRow], { conditionId: 'cond-1', tokenId: 'token-yes' }, 4);
        expect(result.found).toBe(true);
        expect(result.removed).toBe(false);
        expect(result.remainingShares).toBe(6);
        expect(result.positions[0]?.shares).toBe(6);
        // sibling outcome untouched — reference-equal
        expect(result.positions[1]).toBe(noRow);
        expect(result.positions[1]?.shares).toBe(5);
    });

    it('removes the row on a full sell and when shares go to zero or below', () => {
        const full = subtractSharesFromPositions([yesRow], { conditionId: 'cond-1', tokenId: 'token-yes' }, 10);
        expect(full.removed).toBe(true);
        expect(full.remainingShares).toBe(0);
        expect(full.positions).toHaveLength(0);

        const over = subtractSharesFromPositions([yesRow], { conditionId: 'cond-1', tokenId: 'token-yes' }, 12);
        expect(over.removed).toBe(true);
        expect(over.positions).toHaveLength(0);
    });

    it('drops dust remainders below the backend visibility threshold, keeps larger partials', () => {
        // FW-8150: 2.390238 held, 2.39 sold → 0.000238 dust the backend stops serving.
        const dust = subtractSharesFromPositions(
            [makePosition({ conditionId: 'cond-1', tokenId: 'token-yes', shares: 2.390238 })],
            { conditionId: 'cond-1', tokenId: 'token-yes' },
            2.39,
        );
        expect(dust.found).toBe(true);
        expect(dust.removed).toBe(true);
        expect(dust.remainingShares).toBe(0);
        expect(dust.positions).toHaveLength(0);

        // Remainders the backend still serves stay visible — including an exact-0.1
        // remainder, which float subtraction computes as 0.0999…96.
        const exactTenth = subtractSharesFromPositions(
            [makePosition({ conditionId: 'cond-1', tokenId: 'token-yes', shares: 12.5 })],
            { conditionId: 'cond-1', tokenId: 'token-yes' },
            12.4,
        );
        expect(exactTenth.removed).toBe(false);
        expect(exactTenth.positions[0]?.shares).toBeCloseTo(0.1, 9);

        const partial = subtractSharesFromPositions([yesRow], { conditionId: 'cond-1', tokenId: 'token-yes' }, 9.5);
        expect(partial.removed).toBe(false);
        expect(partial.positions[0]?.shares).toBeCloseTo(0.5, 9);

        const missed = subtractSharesFromPositions([yesRow, otherRow], { conditionId: 'cond-x' }, 4);
        expect(missed.found).toBe(false);
        expect(missed.positions[0]).toBe(yesRow);
        expect(missed.positions[1]).toBe(otherRow);
    });

    it('removes the row on the wallet fullSell verdict regardless of cached shares', () => {
        // The cache can be stale-high vs the wallet's fresh availableShares.
        const result = subtractSharesFromPositions(
            [makePosition({ conditionId: 'cond-1', tokenId: 'token-yes', shares: 5 })],
            { conditionId: 'cond-1', tokenId: 'token-yes' },
            2.39,
            undefined,
            true,
        );
        expect(result.found).toBe(true);
        expect(result.removed).toBe(true);
        expect(result.remainingShares).toBe(0);
        expect(result.positions).toHaveLength(0);
    });

    it('rescales current_value with the new share count on a partial sell', () => {
        const row = makePosition({ conditionId: 'cond-1', tokenId: 'token-yes', shares: 10, cur_price: 0.6 });
        row.current_value = 6;
        const result = subtractSharesFromPositions([row], { conditionId: 'cond-1', tokenId: 'token-yes' }, 4);
        expect(result.positions[0]?.shares).toBe(6);
        expect(result.positions[0]?.current_value).toBeCloseTo(3.6, 9);
    });

    it('subtracts via outcomeLabel only for unique conditions', () => {
        const matcher: SoldPositionMatcher = { conditionId: 'cond-1', outcomeLabel: 'yes' };
        const unique = subtractSharesFromPositions([yesRow], matcher, 4);
        expect(unique.found).toBe(true);
        expect(unique.remainingShares).toBe(6);

        const ambiguous = subtractSharesFromPositions([yesRow, noRow], matcher, 4);
        expect(ambiguous.found).toBe(false);
        expect(ambiguous.positions[0]).toBe(yesRow);
        expect(ambiguous.positions[1]).toBe(noRow);
    });
});

describe('parseSellPayload', () => {
    it('parses the FW-8150 extended sell payload', () => {
        expect(
            parseSellPayload({
                action: 'sell',
                address: '0xabc',
                conditionId: 'cond-1',
                tokenId: 'token-yes',
                outcomeLabel: 'Yes',
                shares: 4,
                fullSell: true,
            }),
        ).toEqual({
            address: '0xabc',
            matcher: { conditionId: 'cond-1', tokenId: 'token-yes', outcomeLabel: 'Yes' },
            sharesSold: 4,
            fullSell: true,
        });
    });

    it('omits absent identity fields from the matcher', () => {
        expect(parseSellPayload({ action: 'sell', address: '0xabc', conditionId: 'cond-1', shares: 1 })).toEqual({
            address: '0xabc',
            matcher: { conditionId: 'cond-1' },
            sharesSold: 1,
            fullSell: false,
        });
    });

    it('returns null for legacy payloads, non-sell actions, malformed objects and invalid shares', () => {
        expect(parseSellPayload({ action: 'sell', address: '0xabc' })).toBeNull(); // legacy wallet deploy
        expect(parseSellPayload({ action: 'buy', address: '0xabc', conditionId: 'cond-1', shares: 4 })).toBeNull();
        expect(parseSellPayload('sell')).toBeNull();
        expect(parseSellPayload(42)).toBeNull();
        expect(parseSellPayload(null)).toBeNull();
        expect(parseSellPayload(undefined)).toBeNull();
        expect(parseSellPayload({ action: 'sell', address: '0xabc', conditionId: 'cond-1', shares: 0 })).toBeNull();
        expect(parseSellPayload({ action: 'sell', address: '0xabc', conditionId: 'cond-1', shares: -1 })).toBeNull();
        expect(parseSellPayload({ action: 'sell', address: '0xabc', conditionId: 'cond-1', shares: '4' })).toBeNull();
        expect(parseSellPayload({ action: 'sell', conditionId: 'cond-1', shares: 4 })).toBeNull(); // no address
        expect(parseSellPayload({ action: 'sell', address: '0xabc', shares: 4 })).toBeNull(); // no conditionId
    });
});

describe('applyOptimisticSell', () => {
    let queryClient: QueryClient;

    beforeEach(() => {
        queryClient = new QueryClient();
    });
    afterEach(() => {
        queryClient.clear();
    });

    it('updates the raw infinite shape while preserving envelope, pageParams and untouched pages', () => {
        const key = ['bets', 'positions', 'a', 'current'];
        const nextIndicator = createNextIndicator(INDICATOR, '1');
        const page1 = createPageable([yesRow, noRow], INDICATOR, nextIndicator);
        const page2 = createPageable([otherRow], createIndicator(undefined, '1'));
        queryClient.setQueryData(key, { pages: [page1, page2], pageParams: ['', '1'] });

        const result = applyOptimisticSell(queryClient, {
            queryKey: key,
            shape: 'infinite',
            matcher: { conditionId: 'cond-1', tokenId: 'token-yes' },
            sharesSold: 4,
        });

        expect(result).toEqual({ found: true, removed: false, remainingShares: 6 });
        const updated = queryClient.getQueryData(key) as InfiniteData<Pageable<PredictionPositionDataForUI>>;
        expect(updated.pages[0]?.data[0]?.shares).toBe(6);
        expect(updated.pages[0]?.data[1]).toBe(noRow);
        expect(updated.pages[1]).toBe(page2); // untouched page keeps reference identity
        expect(updated.pageParams).toEqual(['', '1']);
        expect(updated.pages[0]?.nextIndicator).toBe(nextIndicator);
    });

    it('removes the row from the pageable shape while preserving the envelope', () => {
        const key = [Source.Prediction, 'user-current-positions', 'event'];
        const nextIndicator = createNextIndicator(INDICATOR, '1');
        queryClient.setQueryData(key, createPageable([yesRow], INDICATOR, nextIndicator));

        const result = applyOptimisticSell(queryClient, {
            queryKey: key,
            shape: 'pageable',
            matcher: { conditionId: 'cond-1', tokenId: 'token-yes' },
            sharesSold: 10,
        });

        expect(result).toEqual({ found: true, removed: true, remainingShares: 0 });
        const updated = queryClient.getQueryData(key) as Pageable<PredictionPositionDataForUI>;
        expect(updated.data).toEqual([]);
        expect(updated.nextIndicator).toBe(nextIndicator);
        expect(updated.indicator).toBe(INDICATOR);
    });

    it('computes uniqueness over the flattened infinite list, not per page', () => {
        const key = ['bets', 'positions', 'a', 'current'];
        // Same condition split across pages → outcomeLabel-only match is ambiguous.
        const page1 = createPageable([yesRow], INDICATOR);
        const page2 = createPageable([noRow], createIndicator(undefined, '1'));
        const seeded = { pages: [page1, page2], pageParams: ['', '1'] };
        queryClient.setQueryData(key, seeded);

        const result = applyOptimisticSell(queryClient, {
            queryKey: key,
            shape: 'infinite',
            matcher: { conditionId: 'cond-1', outcomeLabel: 'yes' },
            sharesSold: 4,
        });

        expect(result.found).toBe(false);
        expect(queryClient.getQueryData(key)).toBe(seeded); // cache entry untouched
    });

    it('is a no-op when the cache holds no data', () => {
        const result = applyOptimisticSell(queryClient, {
            queryKey: ['missing'],
            shape: 'infinite',
            matcher: { conditionId: 'cond-1', tokenId: 'token-yes' },
            sharesSold: 4,
        });
        expect(result).toEqual({ found: false, removed: false, remainingShares: 0 });
        expect(queryClient.getQueryData(['missing'])).toBeUndefined();
    });
});

describe('pollSoldPositionUntilConverged', () => {
    let queryClient: QueryClient;
    let queryFn: ReturnType<typeof vi.fn>;
    let page: Pageable<PredictionPositionDataForUI>;

    beforeEach(() => {
        vi.useFakeTimers();
        queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        page = createPageable([makePosition({ conditionId: 'cond-1', tokenId: 'token-yes', shares: 10 })], INDICATOR);
        queryFn = vi.fn(() => page);
    });
    afterEach(() => {
        queryClient.clear();
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    async function seedInfinite(key: readonly unknown[]) {
        await queryClient.prefetchInfiniteQuery({
            queryKey: key,
            queryFn: () => queryFn(),
            initialPageParam: '',
            getNextPageParam: () => undefined,
        });
    }

    function firstRowShares(key: readonly unknown[]): number | undefined {
        const data = queryClient.getQueryData(key) as InfiniteData<Pageable<PredictionPositionDataForUI>> | undefined;
        return data?.pages[0]?.data?.[0]?.shares;
    }

    const matcher: SoldPositionMatcher = { conditionId: 'cond-1', tokenId: 'token-yes' };

    it('converges on the first refetch without scheduling a timer', async () => {
        const key = ['q', 'converged'];
        await seedInfinite(key);
        page = createPageable([], INDICATOR); // backend already indexed the sell

        pollSoldPositionUntilConverged(queryClient, {
            queryKey: key,
            shape: 'infinite',
            matcher,
            sharesSold: 10,
            expectedRemainingShares: 0,
        });
        await vi.advanceTimersByTimeAsync(0);

        expect(queryFn).toHaveBeenCalledTimes(2); // seed + single poll refetch
        expect(firstRowShares(key)).toBeUndefined();
        await vi.advanceTimersByTimeAsync(60_000);
        expect(queryFn).toHaveBeenCalledTimes(2); // poll ended, no retries
    });

    it('re-applies the optimistic subtraction between lagging cycles, then converges', async () => {
        const key = ['q', 'lag'];
        await seedInfinite(key);

        pollSoldPositionUntilConverged(queryClient, {
            queryKey: key,
            shape: 'infinite',
            matcher,
            sharesSold: 4,
            expectedRemainingShares: 6,
            intervalMs: 3_000,
        });
        await vi.advanceTimersByTimeAsync(0);

        // The lagging refetch resurrected the full row; the poll subtracted it again.
        expect(queryFn).toHaveBeenCalledTimes(2);
        expect(firstRowShares(key)).toBe(6);

        page = createPageable([makePosition({ conditionId: 'cond-1', tokenId: 'token-yes', shares: 6 })], INDICATOR);
        await vi.advanceTimersByTimeAsync(3_000);

        expect(queryFn).toHaveBeenCalledTimes(3);
        expect(firstRowShares(key)).toBe(6);
        await vi.advanceTimersByTimeAsync(60_000);
        expect(queryFn).toHaveBeenCalledTimes(3); // converged — polling stopped
    });

    it('stops at the retry cap and keeps the optimistic state applied', async () => {
        const key = ['q', 'never'];
        await seedInfinite(key);

        pollSoldPositionUntilConverged(queryClient, {
            queryKey: key,
            shape: 'infinite',
            matcher,
            sharesSold: 10,
            expectedRemainingShares: 0,
            intervalMs: 100,
            maxRetries: 2,
        });
        await vi.advanceTimersByTimeAsync(0);
        await vi.advanceTimersByTimeAsync(100);
        await vi.advanceTimersByTimeAsync(100);
        await vi.advanceTimersByTimeAsync(1_000);

        expect(queryFn).toHaveBeenCalledTimes(4); // seed + 3 capped attempts
        expect(firstRowShares(key)).toBeUndefined(); // row stays removed
    });

    it('cancel clears the timer and stops further refetches', async () => {
        const key = ['q', 'cancel'];
        await seedInfinite(key);

        const cancel = pollSoldPositionUntilConverged(queryClient, {
            queryKey: key,
            shape: 'infinite',
            matcher,
            sharesSold: 4,
            expectedRemainingShares: 6,
            intervalMs: 10_000,
        });
        await vi.advanceTimersByTimeAsync(0);
        expect(queryFn).toHaveBeenCalledTimes(2);

        cancel();
        await vi.advanceTimersByTimeAsync(60_000);
        expect(queryFn).toHaveBeenCalledTimes(2);
        expect(firstRowShares(key)).toBe(6); // optimistic state never rolled back
    });

    it('refetch-only cycles never subtract when the row was not cached at sell time', async () => {
        const key = ['q', 'nocache'];
        await seedInfinite(key);
        // Backend converges to 6 while the client cache held nothing at sell time —
        // without a pre-sell baseline, subtracting would over-subtract.
        page = createPageable([makePosition({ conditionId: 'cond-1', tokenId: 'token-yes', shares: 6 })], INDICATOR);

        pollSoldPositionUntilConverged(queryClient, {
            queryKey: key,
            shape: 'infinite',
            matcher,
            sharesSold: 4,
            expectedRemainingShares: 0,
            reapplyOptimistic: false,
            intervalMs: 100,
            maxRetries: 2,
        });
        await vi.advanceTimersByTimeAsync(0);
        await vi.advanceTimersByTimeAsync(100);
        await vi.advanceTimersByTimeAsync(100);
        await vi.advanceTimersByTimeAsync(1_000);

        // Never converged (6 > 0) but never mutated the backend truth either.
        expect(queryFn).toHaveBeenCalledTimes(4); // seed + 3 capped cycles
        expect(firstRowShares(key)).toBe(6);
    });

    it('survives a rejected refetch and continues until converged', async () => {
        const key = ['q', 'throws'];
        const failNext = { current: false };
        queryFn = vi.fn(() => {
            if (failNext.current) {
                failNext.current = false;
                // Another actor wrote the lagging state, then the refetch fails.
                queryClient.setQueryData(key, {
                    pages: [
                        createPageable(
                            [makePosition({ conditionId: 'cond-1', tokenId: 'token-yes', shares: 10 })],
                            INDICATOR,
                        ),
                    ],
                    pageParams: [''],
                });
                throw new Error('refetch failed');
            }
            return page;
        });
        await queryClient.prefetchInfiniteQuery({
            queryKey: key,
            queryFn: () => queryFn(),
            initialPageParam: '',
            getNextPageParam: () => undefined,
        });
        expect(queryFn).toHaveBeenCalledTimes(1);

        page = createPageable([makePosition({ conditionId: 'cond-1', tokenId: 'token-yes', shares: 6 })], INDICATOR);
        failNext.current = true;
        pollSoldPositionUntilConverged(queryClient, {
            queryKey: key,
            shape: 'infinite',
            matcher,
            sharesSold: 4,
            expectedRemainingShares: 6,
            intervalMs: 3_000,
        });
        await vi.advanceTimersByTimeAsync(0);

        // The rejected cycle still re-applied optimism over the lagging cache.
        expect(queryFn).toHaveBeenCalledTimes(2);
        expect(firstRowShares(key)).toBe(6);

        await vi.advanceTimersByTimeAsync(3_000);
        expect(queryFn).toHaveBeenCalledTimes(3); // retried after the rejection
        expect(firstRowShares(key)).toBe(6);
    });
});

describe('syncSoldPositionToQueries', () => {
    let queryClient: QueryClient;

    beforeEach(() => {
        vi.useFakeTimers();
        queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    });
    afterEach(() => {
        queryClient.clear();
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it('updates every target optimistically and refetches secondary keys once', async () => {
        const infiniteKey = ['bets', 'positions', 'a', 'current'];
        const pageableKey = [Source.Prediction, 'user-current-positions', 'event'];
        const closedKey = ['bets', 'positions', 'a', 'closed'];
        const lagged = createPageable(
            [makePosition({ conditionId: 'cond-1', tokenId: 'token-yes', shares: 10 })],
            INDICATOR,
        );
        const infiniteFn = vi.fn(() => lagged);
        const pageableFn = vi.fn(() => lagged);
        const closedFn = vi.fn(() => lagged);
        await queryClient.prefetchInfiniteQuery({
            queryKey: infiniteKey,
            queryFn: () => infiniteFn(),
            initialPageParam: '',
            getNextPageParam: () => undefined,
        });
        await queryClient.prefetchQuery({ queryKey: pageableKey, queryFn: () => pageableFn() });
        await queryClient.prefetchQuery({ queryKey: closedKey, queryFn: () => closedFn() });

        const cancel = syncSoldPositionToQueries(queryClient, {
            targets: [
                { queryKey: infiniteKey, shape: 'infinite' },
                { queryKey: pageableKey, shape: 'pageable' },
            ],
            secondaryRefetchKeys: [closedKey],
            matcher: { conditionId: 'cond-1', tokenId: 'token-yes' },
            sharesSold: 10,
        });
        await vi.advanceTimersByTimeAsync(0);

        // Lagging refetches resurrected nothing — the optimistic state held.
        const infiniteData = queryClient.getQueryData(infiniteKey) as InfiniteData<
            Pageable<PredictionPositionDataForUI>
        >;
        const pageableData = queryClient.getQueryData(pageableKey) as Pageable<PredictionPositionDataForUI>;
        expect(infiniteData.pages[0]?.data).toEqual([]);
        expect(pageableData.data).toEqual([]);
        // Secondary key refetched once, never optimistically mutated.
        expect(closedFn).toHaveBeenCalledTimes(2);
        expect(queryClient.getQueryData(closedKey)).toEqual(lagged);

        cancel();
    });
});
