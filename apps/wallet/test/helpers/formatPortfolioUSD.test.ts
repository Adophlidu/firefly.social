import { describe, expect, it } from 'vitest';

import { formatPortfolioUSD, formatPortfolioUSDCompact } from '#/helpers/formatPortfolioUSD';

describe('formatPortfolioUSD', () => {
    it('returns "$0" for nullish, zero, negative and non-finite input', () => {
        expect(formatPortfolioUSD(undefined)).toBe('$0');
        expect(formatPortfolioUSD(null)).toBe('$0');
        expect(formatPortfolioUSD(0)).toBe('$0');
        expect(formatPortfolioUSD('-1.5')).toBe('$0');
        expect(formatPortfolioUSD('abc')).toBe('$0');
    });

    it('renders 2 decimals with thousands separators above $0.01', () => {
        expect(formatPortfolioUSD('0.01')).toBe('$0.01');
        expect(formatPortfolioUSD('800.08')).toBe('$800.08');
        expect(formatPortfolioUSD('18900.68')).toBe('$18,900.68');
        expect(formatPortfolioUSD('1000000')).toBe('$1,000,000.00');
    });

    it('truncates — never rounds up', () => {
        expect(formatPortfolioUSD('1.999')).toBe('$1.99');
        expect(formatPortfolioUSD('0.009999')).toBe('$0.0099');
    });

    it('renders 4 decimals for dust between $0.0001 and $0.01', () => {
        expect(formatPortfolioUSD('0.0099')).toBe('$0.0099');
        expect(formatPortfolioUSD('0.0001')).toBe('$0.0001');
    });

    it('renders "$0" below $0.0001', () => {
        expect(formatPortfolioUSD('0.00009')).toBe('$0');
        expect(formatPortfolioUSD('0.00001')).toBe('$0');
    });
});

describe('formatPortfolioUSDCompact', () => {
    it('matches the full format at or below $10k', () => {
        expect(formatPortfolioUSDCompact('0')).toBe('$0');
        expect(formatPortfolioUSDCompact('800.08')).toBe('$800.08');
        expect(formatPortfolioUSDCompact('9999.99')).toBe('$9,999.99');
        expect(formatPortfolioUSDCompact('10000')).toBe('$10k');
    });

    it('renders one decimal in thousands above $10k', () => {
        expect(formatPortfolioUSDCompact('12500')).toBe('$12.5k');
        expect(formatPortfolioUSDCompact('260000')).toBe('$260k');
    });

    it('renders millions with one decimal below $10m and none above', () => {
        expect(formatPortfolioUSDCompact('1200000')).toBe('$1.2M');
        expect(formatPortfolioUSDCompact('12500000')).toBe('$12M');
    });
});
