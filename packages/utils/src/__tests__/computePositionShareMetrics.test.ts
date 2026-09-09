import { describe, expect, it } from 'vitest';

import { computePositionShareMetrics, type PolymarketPositionShareInput } from '../computePositionShareMetrics';

function position(overrides: Partial<PolymarketPositionShareInput> = {}): PolymarketPositionShareInput {
    return {
        is_closed: false,
        avg_price: 0.5,
        shares: 100,
        total_buy: 100,
        pnl: 10,
        pnl_rate: 0.2,
        ...overrides,
    };
}

describe('computePositionShareMetrics boundaries', () => {
    it('falls back to pnl_rate when total_buy and shares are both zero', () => {
        const metrics = computePositionShareMetrics(
            position({ is_closed: true, avg_price: 0, total_buy: 0, shares: 0, pnl: 5, pnl_rate: 0.3 }),
        );
        expect(metrics.totalCost).toBe(0);
        expect(metrics.pnlRate).toBeCloseTo(30);
    });

    it('falls back to pnl_rate when avg_price is zero but shares are held', () => {
        const metrics = computePositionShareMetrics(
            position({ is_closed: true, avg_price: 0, total_buy: 10, pnl: -1, pnl_rate: -0.5 }),
        );
        expect(metrics.pnlRate).toBeCloseTo(-50);
        expect(metrics.status).toBe('lost');
    });

    it('reports exactly -100 for a full loss instead of a float tail', () => {
        const metrics = computePositionShareMetrics(
            position({ is_closed: true, avg_price: 0.07, total_buy: 3, pnl: -0.21 }),
        );
        // 0.07 * 3 is 0.21000000000000002 in float math; BigNumber keeps the cost exact so the
        // clamped rate lands on -100 rather than -99.99999...
        expect(metrics.totalCost).toBe(0.21);
        expect(metrics.pnlRate).toBe(-100);
    });

    it('clamps a loss larger than the cost at -100', () => {
        const metrics = computePositionShareMetrics(
            position({ is_closed: true, avg_price: 0.5, total_buy: 100, pnl: -80 }),
        );
        expect(metrics.pnlRate).toBe(-100);
    });

    it('uses total_buy over shares when both are present', () => {
        const metrics = computePositionShareMetrics(
            position({ is_closed: true, avg_price: 0.5, total_buy: 40, shares: 100, pnl: 10 }),
        );
        expect(metrics.totalCost).toBe(20);
        expect(metrics.pnlRate).toBe(50);
    });

    it('keeps an open position on the server rate and the exact cost', () => {
        const metrics = computePositionShareMetrics(position({ avg_price: 0.07, shares: 3 }));
        expect(metrics.status).toBe('active');
        expect(metrics.totalCost).toBe(0.21);
        expect(metrics.pnlRate).toBeCloseTo(20);
    });
});
