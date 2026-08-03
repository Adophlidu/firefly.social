import {
    formatPerpsFundingPayment,
    formatPerpsPnl,
    formatPerpsPrice,
    type PerpsNumericValue,
} from '@dimensiondev/perps-core/utils';
import BigNumber from 'bignumber.js';

export function getPerpsFundingPaymentPresentation(value: PerpsNumericValue) {
    const payment = new BigNumber(value?.toString() ?? '').negated();
    return {
        formatted: formatPerpsFundingPayment(value),
        direction: payment.isZero()
            ? 'neutral'
            : payment.isPositive()
              ? 'positive'
              : payment.isNegative()
                ? 'negative'
                : 'neutral',
    } as const;
}

export function getPerpsNetClosedPnl(closedPnl: PerpsNumericValue, fee: PerpsNumericValue) {
    return new BigNumber(closedPnl?.toString() ?? '0').minus(fee?.toString() ?? '0');
}

export function formatPerpsPriceUsd(value: PerpsNumericValue, szDecimals: number) {
    const formatted = formatPerpsPrice(value, szDecimals);
    return formatted === '--' ? formatted : `$${formatted}`;
}

export function formatPerpsPnlUsdc(value: PerpsNumericValue) {
    const formatted = formatPerpsPnl(value);
    return formatted === '--' ? '-- USDC' : `${formatted.replace('$', '')} USDC`;
}
