import {
    formatPerpsFundingPayment,
    formatPerpsPnl,
    formatPerpsPrice,
    formatPerpsUsd,
    type PerpsNumericValue,
} from '@dimensiondev/perps-core/utils';
import BigNumber from 'bignumber.js';

const compactNumberFormatter = new Intl.NumberFormat('en-US', {
    notation: 'compact',
    compactDisplay: 'short',
    maximumFractionDigits: 2,
});

function formatPerpsCompactNumber(value: PerpsNumericValue): string | undefined {
    const numericValue = new BigNumber(value?.toString() ?? '');
    if (!numericValue.isFinite() || numericValue.abs().lt(1_000)) return undefined;
    return compactNumberFormatter.format(numericValue.toNumber());
}

export function formatPerpsMarginUsd(value: PerpsNumericValue) {
    const exact = formatPerpsUsd(value);
    const compact = formatPerpsCompactNumber(value);
    return { display: compact ? `$${compact}` : exact, exact };
}

export function formatPerpsFundingPaymentUsd(value: PerpsNumericValue) {
    const exact = formatPerpsFundingPayment(value);
    const payment = new BigNumber(value?.toString() ?? '').negated();
    const compact = formatPerpsCompactNumber(payment);
    if (!compact) return { display: exact, exact };
    return { display: compact.startsWith('-') ? `-$${compact.slice(1)}` : `$${compact}`, exact };
}

export function formatPerpsPnlUsd(value: PerpsNumericValue) {
    const numericValue = new BigNumber(value?.toString() ?? '');
    const exact = formatPerpsPnl(value);
    const compact = formatPerpsCompactNumber(value);
    if (!compact) return { display: exact, exact };
    return {
        display: `${numericValue.isPositive() ? '+' : '-'}$${compact.replace('-', '')}`,
        exact,
    };
}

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

export function getPerpsClosedPnl(direction: string, closedPnl: PerpsNumericValue) {
    if (direction !== 'Close Long' && direction !== 'Close Short') return null;
    return new BigNumber(closedPnl?.toString() ?? '0');
}

export function formatPerpsPriceUsd(value: PerpsNumericValue, szDecimals: number) {
    const formatted = formatPerpsPrice(value, szDecimals);
    return formatted === '--' ? formatted : `$${formatted}`;
}

export function formatPerpsPnlUsdc(value: PerpsNumericValue) {
    const formatted = formatPerpsPnl(value);
    return formatted === '--' ? '-- USDC' : `${formatted.replace('$', '')} USDC`;
}
