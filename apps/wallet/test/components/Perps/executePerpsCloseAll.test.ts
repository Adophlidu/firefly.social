import { describe, expect, it, vi } from 'vitest';

import { executePerpsCloseAll, PerpsPartialSuccessError } from '@/components/Perps/executePerpsCloseAll.js';

describe('executePerpsCloseAll', () => {
    it('closes positions before canceling reduce-only orders', async () => {
        const calls: string[] = [];

        await executePerpsCloseAll({
            closePositions: vi.fn(async () => {
                calls.push('positions');
            }),
            cancelReduceOnlyOrders: vi.fn(async () => {
                calls.push('reduce-only');
            }),
        });

        expect(calls).toEqual(['positions', 'reduce-only']);
    });

    it('preserves the close error and does not cancel reduce-only orders when closing fails', async () => {
        const closeError = new Error('close failed');
        const cancelReduceOnlyOrders = vi.fn().mockResolvedValue(undefined);
        const failure = executePerpsCloseAll({
            closePositions: vi.fn().mockRejectedValue(closeError),
            cancelReduceOnlyOrders,
        });

        await expect(failure).rejects.toBe(closeError);
        expect(cancelReduceOnlyOrders).not.toHaveBeenCalled();
    });

    it('reports partial success when positions close but reduce-only cancellation fails', async () => {
        const failure = executePerpsCloseAll({
            closePositions: vi.fn().mockResolvedValue(undefined),
            cancelReduceOnlyOrders: vi.fn().mockRejectedValue(new Error('cancel failed')),
        });

        await expect(failure).rejects.toBeInstanceOf(PerpsPartialSuccessError);
        await expect(failure).rejects.toThrow('Position closes were submitted');
    });
});
