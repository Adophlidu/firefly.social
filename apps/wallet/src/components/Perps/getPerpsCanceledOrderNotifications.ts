import type { PerpsOrderNotificationResult } from '@dimensiondev/iframe-bridge';
import type { FrontendOpenOrdersResponse } from '@nktkas/hyperliquid/api/info';

import { getPerpsChildOrderIds } from '#/components/Perps/getTopLevelOpenOrders.js';

export function getPerpsCanceledOrderNotifications(
    orderIds: number[],
    orders: FrontendOpenOrdersResponse,
): PerpsOrderNotificationResult[] {
    const ordersById = new Map(orders.map((order) => [order.oid, order]));
    return orderIds.map((orderId) => {
        const family = new Set([orderId]);
        for (const oid of family) {
            const order = ordersById.get(oid);
            if (order) getPerpsChildOrderIds(order.children).forEach((childId) => family.add(childId));
        }

        family.delete(orderId);
        return {
            orderId,
            status: 'canceled',
            ...(family.size ? { childOrderIds: [...family] } : {}),
        };
    });
}
