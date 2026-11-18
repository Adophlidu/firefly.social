import { describe, expect, it, vi } from 'vitest';

import { refetchPolymarketBalances } from '#/queries/polymarket/refetchPolymarketBalances.js';

vi.mock('#/queries/polymarket/getPolymarketUserValueQueryOptions.js', () => ({
    getPolymarketUserValueQueryOptions: (proxy: string) => ({ queryKey: ['user-value', proxy] }),
}));

function client() {
    return { refetchQueries: vi.fn(async () => {}), invalidateQueries: vi.fn(async () => {}) };
}

describe('refetchPolymarketBalances', () => {
    it("refetches the proxy's value and the balances, and invalidates the withdrawable pUSD", async () => {
        const queryClient = client();
        await refetchPolymarketBalances(queryClient as never, '0x00000000000000000000000000000000000000bb');

        expect(queryClient.refetchQueries).toHaveBeenCalledWith({
            queryKey: ['user-value', '0x00000000000000000000000000000000000000bb'],
            exact: true,
            type: 'all',
        });
        expect(queryClient.refetchQueries).toHaveBeenCalledWith({ queryKey: ['polymarket-balance'] });
        expect(queryClient.invalidateQueries).toHaveBeenCalledWith({ queryKey: ['multi-chain-token'] });
    });

    it('skips the value without a proxy and never rejects', async () => {
        const queryClient = client();
        queryClient.refetchQueries.mockRejectedValue(new Error('offline'));

        await expect(refetchPolymarketBalances(queryClient as never, undefined)).resolves.toBeDefined();
        expect(queryClient.refetchQueries).toHaveBeenCalledTimes(1);
    });
});
