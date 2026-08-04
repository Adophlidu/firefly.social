import { formatPerpsUsd } from '@dimensiondev/perps-core/utils';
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
