import { formatPerpsPnl, formatPerpsPrice, type PerpsNumericValue } from '@dimensiondev/perps-core/utils';

export function formatPerpsPriceUsd(value: PerpsNumericValue, szDecimals: number) {
    const formatted = formatPerpsPrice(value, szDecimals);
    return formatted === '--' ? formatted : `$${formatted}`;
}

export function formatPerpsPnlUsdc(value: PerpsNumericValue) {
    const formatted = formatPerpsPnl(value);
    return formatted === '--' ? '-- USDC' : `${formatted.replace('$', '')} USDC`;
}
