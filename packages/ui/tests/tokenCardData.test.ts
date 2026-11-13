import { describe, expect, it } from 'vitest';

import { parseCexTokenDetail, parseDexTokenDetail, parseTokenCardPayload, unwrapFireflyData } from '#/tokenCardData.js';

const SITE = 'https://firefly.social';

describe('parseTokenCardPayload', () => {
    it('accepts the CEX path', () => {
        expect(parseTokenCardPayload({ coingecko_id: 'ethereum' })).toEqual({
            kind: 'cex',
            coingeckoId: 'ethereum',
            symbol: undefined,
        });
        expect(parseTokenCardPayload({ coingecko_id: 'usd-coin', symbol: 'USDC' })).toEqual({
            kind: 'cex',
            coingeckoId: 'usd-coin',
            symbol: 'USDC',
        });
    });

    it('accepts the DEX path', () => {
        expect(
            parseTokenCardPayload({ chain_id: 8453, address: '0x4200000000000000000000000000000000000006' }),
        ).toEqual({
            kind: 'dex',
            chainId: 8453,
            address: '0x4200000000000000000000000000000000000006',
            symbol: undefined,
        });
    });

    it('accepts a Solana mint on the DEX path', () => {
        expect(
            parseTokenCardPayload({ chain_id: 101, address: 'HMYd9tosnUXuNHmq7pXmoePRVBLBBjA3JBfydq6upump' }),
        ).toEqual({
            kind: 'dex',
            chainId: 101,
            address: 'HMYd9tosnUXuNHmq7pXmoePRVBLBBjA3JBfydq6upump',
            symbol: undefined,
        });
    });

    it('rejects both paths at once, or neither', () => {
        expect(parseTokenCardPayload({})).toBeNull();
        expect(parseTokenCardPayload({ symbol: 'ETH' })).toBeNull();
        expect(
            parseTokenCardPayload({
                coingecko_id: 'ethereum',
                chain_id: 1,
                address: '0x0000000000000000000000000000000000000000',
            }),
        ).toBeNull();
    });

    it('rejects malformed identity fields', () => {
        expect(parseTokenCardPayload({ coingecko_id: 'Ethereum' })).toBeNull();
        expect(parseTokenCardPayload({ coingecko_id: 123 })).toBeNull();
        expect(parseTokenCardPayload({ chain_id: 1 })).toBeNull();
        expect(
            parseTokenCardPayload({ chain_id: 0, address: '0x4200000000000000000000000000000000000006' }),
        ).toBeNull();
        expect(parseTokenCardPayload({ chain_id: 1, address: '0xdead' })).toBeNull();
        expect(parseTokenCardPayload({ chain_id: 101, address: 'not a mint 0OIl' })).toBeNull();
    });
});

describe('unwrapFireflyData', () => {
    it('unwraps a { data } envelope but passes a bare object through', () => {
        expect(unwrapFireflyData({ data: { a: 1 } })).toEqual({ a: 1 });
        expect(unwrapFireflyData({ a: 1 })).toEqual({ a: 1 });
        expect(unwrapFireflyData(null)).toBeNull();
        expect(unwrapFireflyData([1, 2])).toBeNull();
    });
});

describe('parseCexTokenDetail', () => {
    it('maps single_token onto the compact card shape', () => {
        const raw = {
            data: {
                name: 'Ethereum',
                symbol: 'eth',
                image: { small: 'https://img/eth.png' },
                market_cap_rank: 2,
                market_data: {
                    token_price_usd: 3421.55,
                    price_change_percentage_24h: -1.8,
                    market_cap_usd: 411000000000,
                    volume_usd_24h: 12000000000,
                    fully_diluted_valuation: 411000000000,
                },
            },
        };
        expect(parseCexTokenDetail(raw, 'ethereum', SITE)).toEqual({
            name: 'Ethereum',
            symbol: 'ETH',
            logo: 'https://img/eth.png',
            priceUsd: 3421.55,
            changePercent24h: -1.8,
            marketCapUsd: 411000000000,
            volume24hUsd: 12000000000,
            fdvUsd: 411000000000,
            rank: 2,
            href: 'https://firefly.social/token/cex/ethereum',
        });
    });

    it('returns null without a name or symbol', () => {
        expect(parseCexTokenDetail({ data: { market_data: {} } }, 'x', SITE)).toBeNull();
        expect(parseCexTokenDetail(null, 'x', SITE)).toBeNull();
    });
});

describe('parseDexTokenDetail', () => {
    it('maps dex/coin/detail (string numbers) onto the compact card shape', () => {
        const raw = {
            data: {
                name: 'Wrapped Ether',
                symbol: 'WETH',
                image: { thumb: 'https://img/weth.png' },
                market_data: {
                    token_price_usd: '3420.1',
                    price_change_percentage_24h: '2.5',
                    // 0 means "not reported" — dropped rather than rendered as "$0".
                    market_cap_usd: '0',
                    fdv_usd: '123456',
                    volume_usd_24h: '98765',
                },
            },
        };
        expect(parseDexTokenDetail(raw, 8453, '0x4200000000000000000000000000000000000006', SITE)).toEqual({
            name: 'Wrapped Ether',
            symbol: 'WETH',
            logo: 'https://img/weth.png',
            priceUsd: 3420.1,
            changePercent24h: 2.5,
            marketCapUsd: undefined,
            volume24hUsd: 98765,
            fdvUsd: 123456,
            href: 'https://firefly.social/token/dex/8453/0x4200000000000000000000000000000000000006',
        });
    });

    it('decodes HTML entities the API leaves in the name', () => {
        const raw = { data: { name: 'SPDR S&amp;P 500 ETF Trust &#8226; Robinhood Token', symbol: 'SPY' } };
        expect(parseDexTokenDetail(raw, 4663, '0x117cc2133c37b721f49de2a7a74833232b3b4c0c', SITE)?.name).toBe(
            'SPDR S&P 500 ETF Trust • Robinhood Token',
        );
    });
});
