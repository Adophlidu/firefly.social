import type { PerpsMarketSource } from '#/providers/telemetry/capturePerpsEvent.js';

export const DEFAULT_PERPS_MARKET = 'BTC-USDC';

export interface PerpsMarketSelectionItem {
    coin: string;
    favorite: boolean;
    favoritedAt?: number;
    categories?: string[];
    isBackendListed?: boolean;
    /** Delisted on Hyperliquid: no candles and no new orders, so it is not offered for selection. */
    isDelisted?: boolean;
}

export type PerpsMarketCategory = string;

export function filterAndOrderPerpsMarkets<T extends PerpsMarketSelectionItem>(
    markets: T[],
    query: string,
    category: PerpsMarketCategory = 'all',
): T[] {
    const normalizedQuery = query.trim().toLowerCase();
    // A delisted market stays only as a favorite, so it can still be found and unstarred.
    const tradable = markets.filter(({ favorite, isDelisted }) => favorite || !isDelisted);
    const scoped =
        category === 'favorites'
            ? tradable.filter(({ favorite }) => favorite)
            : category === 'all'
              ? tradable.filter(({ favorite, isBackendListed = true }) => favorite || isBackendListed)
              : tradable.filter(({ categories }) => categories?.includes(category));
    const filtered = normalizedQuery
        ? scoped.filter(({ coin }) => coin.toLowerCase().includes(normalizedQuery))
        : scoped;
    const favorites = filtered
        .filter(({ favorite }) => favorite)
        .toSorted((first, second) => (first.favoritedAt ?? 0) - (second.favoritedAt ?? 0));
    return [...favorites, ...filtered.filter(({ favorite }) => !favorite)];
}

export type PerpsMarketSortKey = 'volume' | 'change';

export interface PerpsMarketSort {
    key: PerpsMarketSortKey;
    descending: boolean;
}

/** Orders markets by 24h volume or 24h change; a market without the value goes last either way. */
export function sortPerpsMarkets<T extends { volume?: string; priceChangeRatio?: number }>(
    markets: T[],
    { key, descending }: PerpsMarketSort,
): T[] {
    const read = (market: T) => {
        const value = key === 'volume' ? Number(market.volume) : market.priceChangeRatio;
        return value === undefined || Number.isNaN(value) ? undefined : value;
    };
    return markets.toSorted((first, second) => {
        const a = read(first);
        const b = read(second);
        if (a === undefined || b === undefined) return a === b ? 0 : a === undefined ? 1 : -1;
        return descending ? b - a : a - b;
    });
}

export function toRawPerpsMarketName(coin: string) {
    return coin.endsWith('-USDC') ? coin.slice(0, -5) : coin;
}

export function toDisplayPerpsMarketName(coin: string) {
    return coin.endsWith('-USDC') ? coin : `${coin}-USDC`;
}

export function toPerpsCoinDisplayName(coin: string) {
    return toRawPerpsMarketName(coin).split(':').pop() ?? coin;
}

export function toPerpsMarketDisplayName(coin: string) {
    return `${toPerpsCoinDisplayName(coin)}-USDC`;
}

export function decodePerpsMarketRouteParam(coin: string): string | null {
    try {
        return decodeURIComponent(coin);
    } catch {
        return null;
    }
}

export function resolvePerpsMarketRouteParam(coin: string): string | null {
    const decodedCoin = decodePerpsMarketRouteParam(coin);
    if (!decodedCoin || decodedCoin.toUpperCase().endsWith('-USDC')) return null;
    return toDisplayPerpsMarketName(decodedCoin);
}

export function toPerpsMarketPath(coin: string, source?: PerpsMarketSource): string {
    const path = `/perpetuals/${encodeURIComponent(toRawPerpsMarketName(coin))}`;
    return source ? `${path}?source=${encodeURIComponent(source)}` : path;
}
