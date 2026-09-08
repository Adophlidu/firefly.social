import type { PerpsMutationSettled } from '@dimensiondev/iframe-bridge';
import { t } from '@lingui/core/macro';
import BigNumber from 'bignumber.js';

import { getPerpsNotificationMessage } from '#/components/Perps/getPerpsNotificationMessage.js';

export function getPerpsBatchFailureMessage(result: PerpsMutationSettled) {
    if (
        result.status !== 'failed' ||
        !result.partial ||
        !['cancel-all', 'close-all'].includes(result.operation) ||
        !result.orderNotifications?.length ||
        !result.failedCount
    )
        return;
    const succeeded = result.orderNotifications.length;
    const failed = result.failedCount;
    const reason = result.message ?? '';
    return t`Batch partially completed: ${succeeded} succeeded, ${failed} failed. ${reason}`;
}

export function getPerpsMutationSuccessMessage(result: PerpsMutationSettled) {
    if (result.status !== 'success') return;

    switch (result.operation) {
        case 'place-order':
        case 'limit-close':
            return result.orderNotifications?.[0]?.status === 'open' || result.orderOutcome === 'resting'
                ? t`Limit order placed successfully`
                : t`Order submitted.`;
        case 'add-margin':
            return t`Margin added.`;
        case 'edit-tpsl':
            return t`TP/SL update submitted.`;
        case 'market-close':
            return t`Close order submitted.`;
        case 'cancel-order':
            return t`Order canceled`;
        case 'modify-order':
            return t`Order update submitted.`;
        case 'cancel-all':
            return t`Orders canceled.`;
        case 'close-all':
            return t`Close orders submitted.`;
        case 'deposit':
            return t`Deposit submitted.`;
        case 'withdraw':
            return t`Withdrawal submitted.`;
    }
}

export function getPerpsMutationNotification(result: PerpsMutationSettled) {
    if (result.status !== 'success') return;
    const order = result.orderNotifications?.[0];
    if (
        result.operation !== 'close-all' &&
        order?.status === 'filled' &&
        order.coin &&
        order.side &&
        order.amount &&
        order.averagePrice
    ) {
        const total = order.total ?? order.amount;
        return getPerpsNotificationMessage({
            key: `${order.orderId}:filled`,
            coin: order.coin,
            side: order.side,
            status: new BigNumber(order.amount).lt(total) ? 'partial' : 'filled',
            amount: order.amount,
            total,
            averagePrice: order.averagePrice,
        });
    }
    const message = getPerpsMutationSuccessMessage(result);
    return message ? { variant: 'success' as const, message } : undefined;
}
