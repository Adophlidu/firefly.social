import { formatPerpsFundingPayment, formatPerpsPnl, formatPerpsUsd } from '@dimensiondev/perps-core/utils';
import BigNumber from 'bignumber.js';

const compactNumberFormatter = new Intl.NumberFormat('en-US', {
    notation: 'compact',
    compactDisplay: 'short',
    maximumFractionDigits: 2,
});

export function formatPerpsCompactNumber(
    value: BigNumber.Value | undefined,
    minimumMagnitude = 1_000,
): string | undefined {
    const numericValue = new BigNumber(value ?? '');
    if (!numericValue.isFinite() || numericValue.abs().lt(minimumMagnitude)) return undefined;
    return compactNumberFormatter.format(numericValue.toNumber());
}

export function formatPerpsMarketUsd(value: BigNumber.Value | undefined) {
    const exact = formatPerpsUsd(value, { decimalPlaces: 0, minimumDecimalPlaces: 0 });
    const compact = formatPerpsCompactNumber(value, 1_000_000);
    return { display: compact ? `$${compact}` : exact, exact };
}

export function formatPerpsMarginUsd(value: BigNumber.Value | undefined) {
    const exact = formatPerpsUsd(value);
    const compact = formatPerpsCompactNumber(value);
    return { display: compact ? `$${compact}` : exact, exact };
}

export function formatPerpsFundingPaymentUsd(value: BigNumber.Value | undefined) {
    const exact = formatPerpsFundingPayment(value);
    const compact = formatPerpsCompactNumber(new BigNumber(value ?? '').negated());
    if (!compact) return { display: exact, exact };
    return { display: compact.startsWith('-') ? `-$${compact.slice(1)}` : `$${compact}`, exact };
}

export function formatPerpsPnlUsd(value: BigNumber.Value | undefined) {
    const numericValue = new BigNumber(value ?? '');
    const exact = formatPerpsPnl(value);
    const compact = formatPerpsCompactNumber(numericValue);
    if (!compact) return { display: exact, exact };
    return {
        display: `${numericValue.isPositive() ? '+' : '-'}$${compact.replace('-', '')}`,
        exact,
    };
}
