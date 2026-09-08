import type { PerpsOrderNotificationResult } from '@dimensiondev/iframe-bridge';
import type { OrderSuccessResponse } from '@nktkas/hyperliquid/api/exchange';

export function getPerpsOrderNotificationResults(
    response: OrderSuccessResponse,
    primaryOnly = false,
    orders: Array<{ coin: string; side: 'B' | 'A'; total: string }> = [],
): PerpsOrderNotificationResult[] {
    const statuses = primaryOnly ? response.response.data.statuses.slice(0, 1) : response.response.data.statuses;
    return statuses.flatMap((status, index): PerpsOrderNotificationResult[] => {
        if (typeof status !== 'object') return [];
        if ('filled' in status)
            return [
                {
                    orderId: status.filled.oid,
                    status: 'filled',
                    amount: status.filled.totalSz,
                    averagePrice: status.filled.avgPx,
                    ...orders[index],
                },
            ];
        if ('resting' in status) return [{ orderId: status.resting.oid, status: 'open' }];
        return [];
    });
}
