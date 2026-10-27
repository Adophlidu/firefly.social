import { describe, expect, it, vi } from 'vitest';

import { collectPolymarketPositionsV3, toPolymarketPositionCompat, toPolymarketPositionSortBy } from '#/positionsV3.js';

describe('toPolymarketPositionCompat', () => {
    it('maps the snake_case row onto the compat shape', () => {
        expect(
            toPolymarketPositionCompat({
                token_id: '42',
                condition_id: '0xc',
                current_size: 3,
                total_size: 6.25,
                avg_price: 0.164,
                current_price: 1,
                realized_pnl: 1.4748,
                unrealized_pnl: 0.5,
                redeemable: true,
                negative_risk: true,
                outcome_index: 1,
                event_slug: 'world-cup-winner',
                last_event_at: 1_783_811_479,
                resolved_result: 'No',
            }),
        ).toMatchObject({
            asset: '42',
            conditionId: '0xc',
            size: 3,
            totalBought: 6.25,
            avgPrice: 0.164,
            curPrice: 1,
            realizedPnl: 1.4748,
            cashPnl: 0.5,
            redeemable: true,
            negativeRisk: true,
            outcomeIndex: 1,
            eventSlug: 'world-cup-winner',
            timestamp: 1_783_811_479,
            resolvedResult: 'No',
        });
    });

    it('keeps a pending settlement as null instead of 0', () => {
        expect(toPolymarketPositionCompat({ realized_pnl: null }).realizedPnl).toBeNull();
    });
});

describe('toPolymarketPositionSortBy', () => {
    it('translates the compat sort keys v3 supports', () => {
        expect(toPolymarketPositionSortBy('CURRENT')).toBe('CURRENT_VALUE');
        expect(toPolymarketPositionSortBy('TIMESTAMP')).toBe('TIMESTAMP');
        expect(toPolymarketPositionSortBy('REALIZEDPNL')).toBe('REALIZED_PNL');
        expect(toPolymarketPositionSortBy('AVGPRICE')).toBeUndefined();
        expect(toPolymarketPositionSortBy('TITLE')).toBeUndefined();
    });
});

describe('collectPolymarketPositionsV3', () => {
    it('reads a single page unless redeemable rows are excluded', async () => {
        const fetchPage = vi.fn().mockResolvedValue({ result: [{ redeemable: true }], next_cursor: 'next' });

        const { positions, nextCursor } = await collectPolymarketPositionsV3(fetchPage, { limit: 2 });

        expect(fetchPage).toHaveBeenCalledTimes(1);
        expect(positions).toHaveLength(1);
        expect(nextCursor).toBe('next');
    });

    it('stops refilling after a bounded number of requests', async () => {
        const fetchPage = vi.fn().mockResolvedValue({ result: [{ redeemable: true }], next_cursor: 'next' });

        const { positions } = await collectPolymarketPositionsV3(fetchPage, { limit: 2, excludeRedeemable: true });

        expect(fetchPage).toHaveBeenCalledTimes(5);
        expect(positions).toEqual([]);
    });
});
