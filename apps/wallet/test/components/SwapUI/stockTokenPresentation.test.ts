import { describe, expect, it } from 'vitest';

import {
    formatStockMarketCap,
    formatStockPriceChange,
    formatStockTokenAddress,
    formatStockTokenBalance,
    formatStockTokenUsdValue,
    getStockTokenAccessibleName,
    getStockTokenUsdValue,
    getStockPriceChangeState,
    getVisibleStockTokens,
    hasMoreStockTokens,
    resolveStockSelectorBlockingError,
} from '#/components/SwapUI/TokenSelector/stockTokenPresentation.js';

describe('stock token presentation', () => {
    it('formats balances and USD values without rounding up', () => {
        expect(formatStockTokenBalance('1234.56789')).toBe('1,234.56');
        expect(formatStockTokenUsdValue('2235.239')).toBe('$2,235.23');
        expect(formatStockTokenBalance(undefined)).toBe('--');
    });

    it('derives a holding USD value from price and balance', () => {
        expect(getStockTokenUsdValue({ price: 690, balance: '0.00010183' })).toBeCloseTo(0.07026, 5);
        expect(formatStockTokenUsdValue(getStockTokenUsdValue({ price: 690, balance: '0.00010183' }))).toBe('$0.07');
        expect(formatStockTokenUsdValue(getStockTokenUsdValue({ price: 60, balance: '0.00000001' }))).toBe('<$0.01');
        expect(getStockTokenUsdValue({ balance: '1' })).toBeUndefined();
    });

    it('formats market cap with the compact suffix used by the selector', () => {
        expect(formatStockMarketCap('36123')).toBe('$36.1K');
        expect(formatStockMarketCap('2500000')).toBe('$2.5M');
        expect(formatStockMarketCap('0')).toBe('--');
        expect(formatStockMarketCap('invalid')).toBe('--');
    });

    it('formats and classifies 24 hour changes', () => {
        expect(formatStockPriceChange('112.713')).toBe('+112.71%');
        expect(formatStockPriceChange('-3.2')).toBe('-3.20%');
        expect(formatStockPriceChange('0')).toBe('+0.00%');
        expect(formatStockPriceChange(undefined)).toBe('--');
        expect(getStockPriceChangeState('0')).toBe('positive');
        expect(getStockPriceChangeState('-0.01')).toBe('negative');
        expect(getStockPriceChangeState('invalid')).toBe('unavailable');
    });

    it('shortens token addresses and handles a missing address', () => {
        expect(formatStockTokenAddress('0x1234567890abcdef')).toBe('0x1234...cdef');
        expect(formatStockTokenAddress('')).toBe('--');
    });

    it('distinguishes same-name stocks by network, issuer, and address for assistive technology', () => {
        const baseToken = {
            symbol: 'SPCX',
            name: 'SPCX',
            issuer: 'Dinari',
        };

        expect(
            getStockTokenAccessibleName({
                ...baseToken,
                networkName: 'Ethereum',
                address: '0x1234567890abcdef',
                financialSummary: 'Market cap $3.5M; 24-hour change -0.64%',
            }),
        ).toBe('SPCX, SPCX, Ethereum, Dinari, 0x1234...cdef, Market cap $3.5M; 24-hour change -0.64%');
        expect(
            getStockTokenAccessibleName({
                ...baseToken,
                networkName: 'BNB Smart Chain',
                address: '0xabcdef1234567890',
                financialSummary: 'Balance 2.5 SPCX; value $8.75',
            }),
        ).toBe('SPCX, SPCX, BNB Smart Chain, Dinari, 0xabcd...7890, Balance 2.5 SPCX; value $8.75');
    });

    it('limits only collapsed sections to their first three tokens', () => {
        const tokens = ['one', 'two', 'three', 'four'];

        expect(getVisibleStockTokens(tokens, false)).toEqual(['one', 'two', 'three']);
        expect(getVisibleStockTokens(tokens, true)).toBe(tokens);
        expect(hasMoreStockTokens(tokens)).toBe(true);
        expect(hasMoreStockTokens(tokens.slice(0, 3))).toBe(false);
    });

    it('keeps a retryable partial error visible when no stock rows can render', () => {
        const partialError = new Error('Balances unavailable');

        expect(resolveStockSelectorBlockingError(null, partialError, true)).toBe(partialError);
        expect(resolveStockSelectorBlockingError(null, partialError, false)).toBeNull();
        expect(resolveStockSelectorBlockingError(new Error('List unavailable'), partialError, true)?.message).toBe(
            'List unavailable',
        );
    });
});
