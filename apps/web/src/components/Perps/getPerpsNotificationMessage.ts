import { t } from '@lingui/core/macro';

import { toPerpsCoinDisplayName } from '#/components/Perps/marketSelection.js';
import type { PerpsOrderNotification } from '#/components/Perps/PerpsNotificationState.js';

export function getPerpsNotificationMessage(notification: PerpsOrderNotification) {
    const { amount, total, averagePrice, status } = notification;
    const coin = toPerpsCoinDisplayName(notification.coin);
    const side = notification.side === 'B' ? t`Buy` : t`Sell`;
    switch (status) {
        case 'open':
            return { variant: 'success', message: t`Limit order placed successfully` } as const;
        case 'filled':
            return {
                variant: 'success',
                message: averagePrice
                    ? t`Order Filled: ${side} ${amount} ${coin} @ $${averagePrice}`
                    : t`Order Filled: ${side} ${amount} ${coin}`,
            } as const;
        case 'partial':
            return { variant: 'warning', message: t`Partially filled: ${amount}/${total} ${coin}` } as const;
        case 'canceled':
            return { variant: 'success', message: t`Order canceled` } as const;
        default: {
            const reason = getPerpsOrderStatusReason(status);
            return status === 'rejected' ||
                status.endsWith('Rejected') ||
                status === 'reduceOnlyCanceled' ||
                status === 'marginCanceled'
                ? ({ variant: 'error', message: t`Order failed: ${reason}` } as const)
                : ({ variant: 'warning', message: t`Order canceled: ${reason}` } as const);
        }
    }
}

function getPerpsOrderStatusReason(status: string) {
    switch (status) {
        case 'marginCanceled':
        case 'perpMarginRejected':
            return t`Insufficient margin.`;
        case 'reduceOnlyCanceled':
        case 'reduceOnlyRejected':
            return t`The reduce-only order would increase the position.`;
        case 'badAloPxRejected':
            return t`The post-only order would execute immediately.`;
        case 'minTradeNtlRejected':
            return t`Order value is below the minimum.`;
        case 'tickRejected':
            return t`Invalid price increment.`;
        case 'iocCancelRejected':
        case 'marketOrderNoLiquidityRejected':
            return t`Insufficient liquidity.`;
        case 'selfTradeCanceled':
            return t`Self-trade prevention.`;
        case 'badTriggerPxRejected':
            return t`Invalid take-profit or stop-loss price.`;
        case 'delistedCanceled':
            return t`The market was delisted.`;
        case 'scheduledCancel':
            return t`Scheduled cancellation.`;
        default:
            return status;
    }
}
