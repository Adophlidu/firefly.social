import { QueryClient } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getAvailableSharesByConditionIdQueryOptions } from '#/queries/firefly/getAvailableSharesByConditionIdQueryOptions.js';
import { getBetsAvailableUSDQueryOptions } from '#/queries/firefly/getBetsAvailableUSDQueryOptions.js';

const mocks = vi.hoisted(() => ({
    getMultiChainTokenList: vi.fn(),
    getPolymarketPositions: vi.fn(),
}));

vi.mock('#/store/fireflyEndpoint.js', () => ({ getFireflyEndpoint: () => mocks }));

describe('prediction queries without a predict account', () => {
    beforeEach(() => vi.clearAllMocks());

    it('reports a zero balance without a request', async () => {
        const options = getBetsAvailableUSDQueryOptions(null);
        const raw = await new QueryClient().fetchQuery(options);

        expect(mocks.getMultiChainTokenList).not.toHaveBeenCalled();
        expect(options.select?.(raw)).toBe('0');
    });

    it('reports no shares without a request', async () => {
        const options = getAvailableSharesByConditionIdQueryOptions(null, '0xcondition', '1');
        const raw = await new QueryClient().fetchQuery(options);

        expect(mocks.getPolymarketPositions).not.toHaveBeenCalled();
        expect(options.select?.(raw)).toBe('0');
    });

    it('keeps the shared cache key of an existing account', () => {
        const proxy = '0x00000000000000000000000000000000000000AA';
        expect(getBetsAvailableUSDQueryOptions(proxy).queryKey).toEqual([
            'multi-chain-token',
            proxy.toLowerCase(),
            137,
        ]);
    });
});
