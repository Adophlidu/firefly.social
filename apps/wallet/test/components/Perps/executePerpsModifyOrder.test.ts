import type { FrontendOpenOrdersResponse } from '@nktkas/hyperliquid/api/info';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { executePerpsModifyOrder } from '#/components/Perps/executePerpsModifyOrder.js';

const mocks = vi.hoisted(() => ({
    close: vi.fn(),
    batchModify: vi.fn(),
    allPerpMetas: vi.fn(),
    frontendOpenOrders: vi.fn(),
    createPerpsClient: vi.fn(),
}));

vi.mock('@dimensiondev/perps-core', async (importOriginal) => ({
    ...(await importOriginal()),
    createPerpsClient: mocks.createPerpsClient,
}));

const limitOrder = {
    coin: 'ETH',
    side: 'B',
    limitPx: '2000',
    sz: '0.01',
    oid: 7,
    timestamp: 0,
    origSz: '0.01',
    triggerCondition: 'N/A',
    isTrigger: false,
    triggerPx: '0',
    children: [],
    isPositionTpsl: false,
    reduceOnly: false,
    orderType: 'Limit',
    tif: 'Gtc',
    cloid: null,
} satisfies FrontendOpenOrdersResponse[number];

describe('executePerpsModifyOrder', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.batchModify.mockResolvedValue({
            status: 'ok',
            response: { type: 'order', data: { statuses: [{ resting: { oid: 8 } }] } },
        });
        mocks.allPerpMetas.mockResolvedValue([{ universe: [{ name: 'ETH', szDecimals: 4 }] }]);
        mocks.frontendOpenOrders.mockResolvedValue([limitOrder]);
        mocks.createPerpsClient.mockReturnValue({
            info: {
                allPerpMetas: mocks.allPerpMetas,
                frontendOpenOrders: mocks.frontendOpenOrders,
            },
            createExchangeClient: () => ({ batchModify: mocks.batchModify }),
            close: mocks.close,
        });
    });

    it('modifies the current order without opening a wallet route', async () => {
        const walletClient = {} as never;

        const results = await executePerpsModifyOrder({
            intent: { kind: 'modify-order', coin: 'ETH-USDC', orderId: '7', field: 'price', value: '2100' },
            address: '0x0000000000000000000000000000000000000001',
            walletClient,
        });

        expect(mocks.frontendOpenOrders).toHaveBeenCalledWith({
            user: '0x0000000000000000000000000000000000000001',
            dex: '',
        });
        expect(results).toEqual([{ orderId: 8, status: 'open' }]);
        expect(mocks.batchModify).toHaveBeenCalledWith({
            modifies: [
                {
                    oid: 7,
                    order: { a: 0, b: true, p: '2100', s: '0.01', r: false, t: { limit: { tif: 'Gtc' } } },
                },
            ],
        });
        expect(mocks.close).toHaveBeenCalledOnce();
    });

    it('keeps signing disabled when the target order disappeared', async () => {
        mocks.frontendOpenOrders.mockResolvedValue([]);

        await expect(
            executePerpsModifyOrder({
                intent: { kind: 'modify-order', coin: 'ETH-USDC', orderId: '7', field: 'size', value: '0.02' },
                address: '0x0000000000000000000000000000000000000001',
                walletClient: {} as never,
            }),
        ).rejects.toThrow('The order is no longer available.');
        expect(mocks.batchModify).not.toHaveBeenCalled();
        expect(mocks.close).toHaveBeenCalledOnce();
    });
});
