import type { PerpsOrderNotificationResult } from '@dimensiondev/iframe-bridge';
import { ApiRequestError } from '@nktkas/hyperliquid/api/exchange';
import type { FrontendOpenOrdersResponse } from '@nktkas/hyperliquid/api/info';

import { getPerpsCanceledOrderNotifications } from '#/components/Perps/getPerpsCanceledOrderNotifications.js';

export class PerpsBatchError extends Error {
    constructor(
        cause: ApiRequestError,
        readonly orderNotifications: PerpsOrderNotificationResult[],
        readonly failedCount: number,
    ) {
        super(cause.message, { cause });
    }
}

export function toPerpsBatchError(error: unknown, cancelOrderIds?: number[], orders: FrontendOpenOrdersResponse = []) {
    if (!(error instanceof ApiRequestError)) return error;
    const response = error.response as { response?: { data?: { statuses?: unknown } } } | null;
    const statuses = response?.response?.data?.statuses;
    if (!Array.isArray(statuses)) return error;
    const orderNotifications: PerpsOrderNotificationResult[] = [];
    let failedCount = 0;
    for (const [index, status] of statuses.entries()) {
        if (status && typeof status === 'object' && 'error' in status) {
            failedCount += 1;
        } else if (cancelOrderIds && status === 'success' && cancelOrderIds[index] !== undefined) {
            orderNotifications.push(...getPerpsCanceledOrderNotifications([cancelOrderIds[index]], orders));
        } else if (status && typeof status === 'object') {
            const filled = 'filled' in status;
            const order = filled ? status.filled : status.resting;
            if (order && Number.isSafeInteger(order.oid) && order.oid >= 0) {
                orderNotifications.push({ orderId: order.oid, status: filled ? 'filled' : 'open' });
            }
        }
    }

    return failedCount && orderNotifications.length
        ? new PerpsBatchError(error, orderNotifications, failedCount)
        : error;
}
