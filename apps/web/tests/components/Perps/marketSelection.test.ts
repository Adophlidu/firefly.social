import { resolvePerpsMarketIconBackground, resolvePerpsMarketIconUrl } from '@dimensiondev/perps-core/utils';
import { describe, expect, it } from 'vitest';

import {
    decodePerpsMarketRouteParam,
    DEFAULT_PERPS_MARKET,
    filterAndOrderPerpsMarkets,
    resolvePerpsMarketRouteParam,
    sortPerpsMarkets,
    toPerpsCoinDisplayName,
    toPerpsMarketDisplayName,
    toPerpsMarketPath,
} from '#/components/Perps/marketSelection.js';

interface MarketFixture {
    coin: string;
    favorite: boolean;
    favoritedAt?: number;
    categories?: string[];
    isBackendListed?: boolean;
}

const markets: MarketFixture[] = [
    { coin: 'BTC-USDC', favorite: false, categories: ['all', 'crypto'] },
    { coin: 'SOL-USDC', favorite: true, favoritedAt: 200, categories: ['all', 'crypto'] },
    { coin: 'ETH-USDC', favorite: false },
    { coin: 'DOGE-USDC', favorite: true, favoritedAt: 100, categories: ['all', 'meme'] },
];

describe('Perpetuals market selection contract', () => {
    it('leaves delisted markets out of every list and search unless they are a favorite', () => {
        const withDelisted = [
            { coin: 'POL-USDC', favorite: false, categories: ['crypto'] },
            { coin: 'MATIC-USDC', favorite: false, categories: ['crypto'], isDelisted: true },
            { coin: 'FTM-USDC', favorite: true, favoritedAt: 1, categories: ['crypto'], isDelisted: true },
        ];
        const coins = (query: string, category?: string) =>
            filterAndOrderPerpsMarkets(withDelisted, query, category).map(({ coin }) => coin);

        expect(coins('matic')).toEqual([]);
        expect(coins('', 'all')).toEqual(['FTM-USDC', 'POL-USDC']);
        expect(coins('', 'crypto')).toEqual(['FTM-USDC', 'POL-USDC']);
        expect(coins('', 'favorites')).toEqual(['FTM-USDC']);
    });

    it('hides HIP-3 DEX prefixes only in display names', () => {
        expect(toPerpsCoinDisplayName('xyz:SNDK-USDC')).toBe('SNDK'); // ASSERTION (frozen)
        expect(toPerpsMarketDisplayName('xyz:SNDK')).toBe('SNDK-USDC'); // ASSERTION (frozen)
        expect(toPerpsMarketDisplayName('BTC-USDC')).toBe('BTC-USDC'); // ASSERTION (frozen)
    });

    it('orders favorites oldest-first and preserves API order for every remaining market', () => {
        expect(filterAndOrderPerpsMarkets(markets, '').map((market) => market.coin)).toEqual([
            'DOGE-USDC',
            'SOL-USDC',
            'BTC-USDC',
            'ETH-USDC',
        ]); // ASSERTION (frozen)
    });

    it('limits All to backend-listed markets plus favorites', () => {
        const scopedMarkets: MarketFixture[] = [
            { coin: 'BTC-USDC', favorite: false, isBackendListed: true },
            { coin: 'SOL-USDC', favorite: true, favoritedAt: 100, isBackendListed: false },
            { coin: 'HYPE-USDC', favorite: false, isBackendListed: false },
        ];

        expect(filterAndOrderPerpsMarkets(scopedMarkets, '').map((market) => market.coin)).toEqual([
            'SOL-USDC',
            'BTC-USDC',
        ]); // ASSERTION (frozen)
    });

    it('searches case-insensitively without changing the contract order', () => {
        expect(filterAndOrderPerpsMarkets(markets, 'do').map((market) => market.coin)).toEqual(['DOGE-USDC']); // ASSERTION (frozen)
        expect(filterAndOrderPerpsMarkets(markets, 'usdc').map((market) => market.coin)).toEqual([
            'DOGE-USDC',
            'SOL-USDC',
            'BTC-USDC',
            'ETH-USDC',
        ]); // ASSERTION (frozen)
    });

    it('limits the favorites category before applying search', () => {
        expect(filterAndOrderPerpsMarkets(markets, '', 'favorites').map((market) => market.coin)).toEqual([
            'DOGE-USDC',
            'SOL-USDC',
        ]); // ASSERTION (frozen)
        expect(filterAndOrderPerpsMarkets(markets, 'sol', 'favorites').map((market) => market.coin)).toEqual([
            'SOL-USDC',
        ]); // ASSERTION (frozen)
    });

    it('filters API-backed categories using the token mapping', () => {
        expect(filterAndOrderPerpsMarkets(markets, '', 'crypto').map((market) => market.coin)).toEqual([
            'SOL-USDC',
            'BTC-USDC',
        ]); // ASSERTION (frozen)
        expect(filterAndOrderPerpsMarkets(markets, '', 'meme').map((market) => market.coin)).toEqual(['DOGE-USDC']); // ASSERTION (frozen)
    });

    it('builds official Hyperliquid icon URLs from raw market names', () => {
        expect(resolvePerpsMarketIconUrl('BTC-USDC')).toBe('https://app.hyperliquid.xyz/coins/BTC.svg'); // ASSERTION (frozen)
        expect(resolvePerpsMarketIconUrl('xyz:TSLA-USDC')).toBe('https://app.hyperliquid.xyz/coins/xyz%3ATSLA.svg'); // ASSERTION (frozen)
    });

    it('resolves official Hyperliquid icon background colors', () => {
        expect(resolvePerpsMarketIconBackground('WLD-USDC')).toBe('white'); // ASSERTION (frozen)
        expect(resolvePerpsMarketIconBackground('FET-USDC')).toBe('#202944'); // ASSERTION (frozen)
        expect(resolvePerpsMarketIconBackground('BTC-USDC')).toBeUndefined(); // ASSERTION (frozen)
    });

    it('decodes encoded dynamic route parameters before querying market data', () => {
        expect(decodePerpsMarketRouteParam('xyz%3ATSLA-USDC')).toBe('xyz:TSLA-USDC'); // ASSERTION (frozen)
        expect(decodePerpsMarketRouteParam('xyz:TSLA-USDC')).toBe('xyz:TSLA-USDC'); // ASSERTION (frozen)
    });

    it('normalizes raw route params to internal USDC market names', () => {
        expect(resolvePerpsMarketRouteParam('BTC')).toBe('BTC-USDC'); // ASSERTION (frozen)
        expect(resolvePerpsMarketRouteParam('xyz%3ATSLA')).toBe('xyz:TSLA-USDC'); // ASSERTION (frozen)
    });

    it('rejects legacy USDC-suffixed route params', () => {
        expect(resolvePerpsMarketRouteParam('BTC-USDC')).toBeNull(); // ASSERTION (frozen)
        expect(resolvePerpsMarketRouteParam('xyz%3ATSLA-USDC')).toBeNull(); // ASSERTION (frozen)
    });

    it('builds raw market paths from internal market names', () => {
        expect(toPerpsMarketPath('BTC-USDC')).toBe('/perpetuals/BTC'); // ASSERTION (frozen)
        expect(toPerpsMarketPath('xyz:TSLA-USDC')).toBe('/perpetuals/xyz%3ATSLA'); // ASSERTION (frozen)
        expect(toPerpsMarketPath('BTC-USDC', 'following')).toBe('/perpetuals/BTC?source=following'); // ASSERTION (frozen)
    });
});

describe('sortPerpsMarkets', () => {
    const rows = [
        { coin: 'A', volume: '10', priceChangeRatio: 0.02 },
        { coin: 'B', volume: undefined, priceChangeRatio: undefined },
        { coin: 'C', volume: '300', priceChangeRatio: -0.05 },
        { coin: 'D', volume: '20', priceChangeRatio: 0.1 },
    ];
    const order = (key: 'volume' | 'change', descending: boolean) =>
        sortPerpsMarkets(rows, { key, descending }).map((row) => row.coin);

    it('orders by volume in both directions', () => {
        expect(order('volume', true)).toEqual(['C', 'D', 'A', 'B']);
        expect(order('volume', false)).toEqual(['A', 'D', 'C', 'B']);
    });

    it('orders by 24h change and keeps markets without a value last', () => {
        expect(order('change', true)).toEqual(['D', 'A', 'C', 'B']);
        expect(order('change', false)).toEqual(['C', 'A', 'D', 'B']);
    });

    it('does not reorder the input', () => {
        order('volume', true);
        expect(rows.map((row) => row.coin)).toEqual(['A', 'B', 'C', 'D']);
    });
});
