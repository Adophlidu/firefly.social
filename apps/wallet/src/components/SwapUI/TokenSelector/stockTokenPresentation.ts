import { formatMarketCap } from '@dimensiondev/utils/formatMarketCap';
import { formatTokenUSD } from '@dimensiondev/utils/formatTokenUSD';
import { formatTokenAddress } from '@dimensiondev/web3/utils/formatAddress';
import { formatTokenItemAmount } from '@dimensiondev/web3/utils/formatTokenAmount';
import { BigNumber } from 'bignumber.js';

export const DEFAULT_VISIBLE_STOCK_TOKEN_COUNT = 3;

export type StockTokenNumericValue = string | number;
export type StockPriceChangeState = 'positive' | 'negative' | 'unavailable';

function toFiniteBigNumber(value: StockTokenNumericValue | null | undefined): BigNumber | null {
    if (value === null || value === undefined || value === '') return null;

    const amount = new BigNumber(value);
    return amount.isFinite() ? amount : null;
}

export function formatStockTokenAddress(address: string): string {
    return address ? formatTokenAddress(address) : '--';
}

export function getStockTokenAccessibleName(token: {
    symbol: string;
    name: string;
    address: string;
    networkName?: string;
    issuer?: string | null;
    financialSummary?: string;
}): string {
    const formattedAddress = formatStockTokenAddress(token.address);
    return [
        token.symbol,
        token.name,
        token.networkName,
        token.issuer,
        formattedAddress === '--' ? null : formattedAddress,
        token.financialSummary,
    ]
        .filter((value): value is string => !!value)
        .join(', ');
}

export function formatStockTokenBalance(value: StockTokenNumericValue | null | undefined): string {
    const amount = toFiniteBigNumber(value);
    return amount ? formatTokenItemAmount(amount) : '--';
}

export function formatStockTokenUsdValue(value: StockTokenNumericValue | null | undefined): string {
    const amount = toFiniteBigNumber(value);
    return amount ? formatTokenUSD(amount.toFixed(), { minDisplay: 0.01 }) : '--';
}

/** USD value of a holding: price × balance, or undefined when either is missing. */
export function getStockTokenUsdValue(token: {
    price?: StockTokenNumericValue | null;
    balance?: StockTokenNumericValue | null;
}): number | undefined {
    const price = toFiniteBigNumber(token.price);
    const balance = toFiniteBigNumber(token.balance);
    return price && balance ? price.multipliedBy(balance).toNumber() : undefined;
}

export function formatStockMarketCap(value: StockTokenNumericValue | null | undefined): string {
    const amount = toFiniteBigNumber(value);
    if (!amount || amount.isLessThanOrEqualTo(0)) return '--';

    return formatMarketCap(amount, 1, '$');
}

export function formatStockPriceChange(value: StockTokenNumericValue | null | undefined): string {
    const amount = toFiniteBigNumber(value);
    if (!amount) return '--';

    return `${amount.isNegative() ? '' : '+'}${amount.toFixed(2)}%`;
}

export function getStockPriceChangeState(value: StockTokenNumericValue | null | undefined): StockPriceChangeState {
    const amount = toFiniteBigNumber(value);
    if (!amount) return 'unavailable';

    return amount.isNegative() ? 'negative' : 'positive';
}

export function getVisibleStockTokens<T>(
    tokens: readonly T[],
    expanded: boolean,
    visibleCount = DEFAULT_VISIBLE_STOCK_TOKEN_COUNT,
): readonly T[] {
    return expanded ? tokens : tokens.slice(0, Math.max(0, visibleCount));
}

export function hasMoreStockTokens(
    tokens: readonly unknown[],
    visibleCount = DEFAULT_VISIBLE_STOCK_TOKEN_COUNT,
): boolean {
    return tokens.length > Math.max(0, visibleCount);
}

export function resolveStockSelectorBlockingError<T>(
    criticalError: T | null | undefined,
    partialError: T | null | undefined,
    hasNoResults: boolean,
): T | null {
    return criticalError ?? (hasNoResults ? (partialError ?? null) : null);
}
