import type { FrontendOpenOrdersResponse } from '@nktkas/hyperliquid/api/info';
import { ApiRequestError } from '@nktkas/hyperliquid/api/exchange';
import { describe, expect, it } from 'vitest';

import { getTopLevelOpenOrders } from '#/components/Perps/getTopLevelOpenOrders.js';
import { getPerpsCanceledOrderNotifications } from '#/components/Perps/getPerpsCanceledOrderNotifications.js';
import { toPerpsBatchError } from '#/components/Perps/PerpsBatchError.js';

function createOrder(oid: number, children: unknown[] = []) {
    return {
        coin: 'ETH',
        side: 'B',
        limitPx: '1824.1',
        sz: '0.0322',
        oid,
        timestamp: 1,
        origSz: '0.0322',
        triggerCondition: 'N/A',
        isTrigger: false,
        triggerPx: '0',
        children,
        isPositionTpsl: false,
        reduceOnly: false,
        orderType: 'Limit',
        tif: 'Gtc',
        cloid: null,
    } satisfies FrontendOpenOrdersResponse[number];
}

describe('getTopLevelOpenOrders', () => {
    it('excludes attached children from a cancel-all request', () => {
        const parent = createOrder(1, [{ oid: 2 }, { order: { oid: 3 } }]);
        const takeProfit = createOrder(2);
        const stopLoss = createOrder(3);
        const independent = createOrder(4);

        expect(getTopLevelOpenOrders([parent, takeProfit, stopLoss, independent]).map((order) => order.oid)).toEqual([
            1, 4,
        ]);
    });

    it('keeps TP/SL orders whose parent is no longer open', () => {
        expect(getTopLevelOpenOrders([createOrder(2), createOrder(3)]).map((order) => order.oid)).toEqual([2, 3]);
    });

    it('includes attached TP/SL in the receipt without counting them as separate requests', () => {
        const parent = createOrder(1, [{ oid: 2 }, { order: { oid: 3 } }]);
        const orders = [parent, createOrder(2), createOrder(3), createOrder(4)];
        const targets = getTopLevelOpenOrders(orders).map((order) => order.oid);
        expect(getPerpsCanceledOrderNotifications(targets, orders)).toEqual([
            { orderId: 1, status: 'canceled', childOrderIds: [2, 3] },
            { orderId: 4, status: 'canceled' },
        ]);
    });

    it('captures children present only in a nested parent snapshot and deduplicates IDs', () => {
        const parent = createOrder(1, [{ oid: 2, children: [{ oid: 3 }] }, 3, { order: { oid: 2 } }]);
        expect(getPerpsCanceledOrderNotifications([1], [parent])).toEqual([
            { orderId: 1, status: 'canceled', childOrderIds: [2, 3] },
        ]);
    });

    it('includes only the successfully canceled parent family in a partial failure', () => {
        const orders = [createOrder(1, [2, 3]), createOrder(4, [5, 6])];
        const error = new ApiRequestError({
            response: { data: { statuses: ['success', { error: 'Already filled' }] } },
        });
        expect(toPerpsBatchError(error, [1, 4], orders)).toMatchObject({
            orderNotifications: [{ orderId: 1, status: 'canceled', childOrderIds: [2, 3] }],
            failedCount: 1,
        });
    });
});
