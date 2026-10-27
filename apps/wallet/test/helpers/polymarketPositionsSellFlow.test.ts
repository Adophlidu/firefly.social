// FW-8150: the BetEventClient onSuccess sell block plus the Positions.tsx render
// path, exercised against the real cache helpers (QA repro: LoL BO5 series, zh locale).
import { QueryClient, type InfiniteData } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
    filterSoldPositions,
    getPositionsQueryKey,
    getSoldPositionsQueryKey,
    markSoldPosition,
    optimisticSubtractPositionShares,
    type PositionsPage,
} from '#/helpers/polymarketPositionsCache.js';
import type { PolymarketPosition } from '#/providers/types/Firefly.js';

const PROXY = '0x5899e801ab9f461dfb21ffc018ed551484c1652e';

// Series-winner market lol-edg-nip-2026-08-28 — gamma identity.
const SERIES_CONDITION_ID = '0x9893654190d2c912d363012781a5e7239503e591131f30bb4dc025a25a2f2fbd';
const NIP_TOKEN_ID = '99828674624596559659496519419060145036995281622272357322293046809068624828831';

// Backend row shape for the same position: abbreviated outcome, data-api asset.
function makeRow(): PolymarketPosition {
    return {
        is_closed: false,
        negRisk: false,
        isClaimable: false,
        isWin: false,
        isConfirming: false,
        event_slugs: ['lol-edg-nip-2026-08-28'],
        cur_price: 0.999,
        current_value: 2.39,
        title: 'LoL: EDward Gaming vs Ninjas in Pyjamas (BO5) - LPL Knights Rivals',
        image: '',
        offset: 1,
        closed_time: 0,
        conditionId: SERIES_CONDITION_ID,
        vote_status: 'NIP',
        resolvedResult: '',
        umaResolutionStatus: 'resolved',
        umaResolutionStatuses: [],
        wallet: PROXY,
        tokenId: NIP_TOKEN_ID,
        Id: NIP_TOKEN_ID,
        shares: 2.39,
        total_buy: 2.39,
        avg_price: 0.75,
        notfill_pnl: 0,
        fill_pnl: 0,
        pnl: 0.6,
        pnl_rate: 0.33,
        marketSlug: 'lol-edg-nip-2026-08-28',
    } as PolymarketPosition;
}

describe('FW-8150 wallet positions sell flow', () => {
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

    async function seedPositionsCache(row: PolymarketPosition) {
        // Positions.tsx shape: ['polymarket-positions', proxy, 'current'], infinite.
        await queryClient.prefetchInfiniteQuery({
            queryKey: getPositionsQueryKey(PROXY as `0x${string}`),
            queryFn: () => ({ data: [row], nextCursor: undefined }) satisfies PositionsPage,
            initialPageParam: null as string | null,
            getNextPageParam: (lastPage: PositionsPage) => lastPage.nextCursor,
        });
    }

    function visibleRows() {
        // Positions.tsx: flatten pages, drop shares <= 0, then filter sold markers.
        const data = queryClient.getQueryData(getPositionsQueryKey(PROXY as `0x${string}`)) as
            | InfiniteData<PositionsPage>
            | undefined;
        const rows = (data?.pages ?? []).flatMap((page) => page?.data ?? []).filter((x) => x.shares > 0);
        const soldPositions = (queryClient.getQueryData(getSoldPositionsQueryKey(PROXY as `0x${string}`)) ??
            []) as Parameters<typeof filterSoldPositions>[1];
        return filterSoldPositions(rows, soldPositions);
    }

    it('hides the fully-sold row across a lagging refetch (gamma matcher identity)', async () => {
        const row = makeRow();
        await seedPositionsCache(row);

        // BetEventClient onSuccess SELL block (market sell, fullSell=true):
        const matcher = {
            conditionId: SERIES_CONDITION_ID,
            tokenId: NIP_TOKEN_ID,
            outcomeLabel: 'ninjas in pyjamas', // gamma full name vs row's "NIP" — label leg dead
        };
        await queryClient.cancelQueries({ queryKey: getPositionsQueryKey(PROXY as `0x${string}`), exact: true });
        const { positionRemoved } = optimisticSubtractPositionShares(queryClient, {
            proxyAddress: PROXY as `0x${string}`,
            matcher,
            sharesToSubtract: 2.39,
        });
        const fullSell = true;
        if (fullSell || positionRemoved) {
            markSoldPosition(queryClient, { proxyAddress: PROXY as `0x${string}`, matcher });
        }
        // Background refetch returns the lagging backend row (sell not indexed yet).
        await queryClient.refetchQueries({
            queryKey: getPositionsQueryKey(PROXY as `0x${string}`),
            exact: true,
            type: 'all',
        });

        expect(positionRemoved).toBe(true);
        expect(visibleRows()).toEqual([]);
    });

    it('still hides the row when availableShares was stale (fullSell=false) but identity matches', async () => {
        const row = makeRow();
        await seedPositionsCache(row);

        const matcher = { conditionId: SERIES_CONDITION_ID, tokenId: NIP_TOKEN_ID };
        await queryClient.cancelQueries({ queryKey: getPositionsQueryKey(PROXY as `0x${string}`), exact: true });
        const { positionRemoved } = optimisticSubtractPositionShares(queryClient, {
            proxyAddress: PROXY as `0x${string}`,
            matcher,
            sharesToSubtract: 2.39,
        });
        if (positionRemoved) {
            markSoldPosition(queryClient, { proxyAddress: PROXY as `0x${string}`, matcher });
        }
        await queryClient.refetchQueries({
            queryKey: getPositionsQueryKey(PROXY as `0x${string}`),
            exact: true,
            type: 'all',
        });

        expect(positionRemoved).toBe(true);
        expect(visibleRows()).toEqual([]);
    });

    it('FW-8150 regression: dust-remainder sell (2.390238 held, 2.39 sold) removes and marks the row', async () => {
        // QA repro numbers: the 0.000238 dust remainder is above fullSell's 1e-6
        // epsilon, so only the dust-threshold removal can set the marker.
        const row = { ...makeRow(), shares: 2.390238 };
        await seedPositionsCache(row);

        const matcher = { conditionId: SERIES_CONDITION_ID, tokenId: NIP_TOKEN_ID };
        await queryClient.cancelQueries({ queryKey: getPositionsQueryKey(PROXY as `0x${string}`), exact: true });
        const { positionRemoved } = optimisticSubtractPositionShares(queryClient, {
            proxyAddress: PROXY as `0x${string}`,
            matcher,
            sharesToSubtract: 2.39,
        });
        const fullSell = 2.390238 - 2.39 <= 0.000001; // false — SellForm's epsilon
        expect(fullSell).toBe(false);
        if (fullSell || positionRemoved) {
            markSoldPosition(queryClient, { proxyAddress: PROXY as `0x${string}`, matcher });
        }
        await queryClient.refetchQueries({
            queryKey: getPositionsQueryKey(PROXY as `0x${string}`),
            exact: true,
            type: 'all',
        });

        expect(positionRemoved).toBe(true);
        expect(visibleRows()).toEqual([]);
    });

    it('GHOST: no marker survives when fullSell=false and the matcher identity misses', async () => {
        // The ghost needs BOTH legs to fail: stale availableShares AND wrong gamma identity.
        const row = makeRow();
        await seedPositionsCache(row);

        const matcher = {
            conditionId: '0x0000000000000000000000000000000000000000000000000000000000000000',
            tokenId: '1',
        };
        await queryClient.cancelQueries({ queryKey: getPositionsQueryKey(PROXY as `0x${string}`), exact: true });
        const { positionRemoved } = optimisticSubtractPositionShares(queryClient, {
            proxyAddress: PROXY as `0x${string}`,
            matcher,
            sharesToSubtract: 2.39,
        });
        if (positionRemoved) {
            markSoldPosition(queryClient, { proxyAddress: PROXY as `0x${string}`, matcher });
        }
        await queryClient.refetchQueries({
            queryKey: getPositionsQueryKey(PROXY as `0x${string}`),
            exact: true,
            type: 'all',
        });

        expect(positionRemoved).toBe(false);
        expect(visibleRows()).toHaveLength(1); // ghost row — the reproduced bug
    });
});
