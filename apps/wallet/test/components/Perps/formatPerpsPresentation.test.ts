import { describe, expect, it } from 'vitest';

import { formatPerpsPnlUsdc, formatPerpsPriceUsd } from '@/components/Perps/formatPerpsPresentation.js';

describe('formatPerpsPriceUsd', () => {
    it('uses contract-dependent price precision', () => {
        expect(formatPerpsPriceUsd('29781.3', 5)).toBe('$29,781');
        expect(formatPerpsPriceUsd('1882.74', 4)).toBe('$1,882.7');
        expect(formatPerpsPriceUsd('0.00123456', 2)).toBe('$0.0012');
    });

    it('does not prefix the empty placeholder with a currency symbol', () => {
        expect(formatPerpsPriceUsd(undefined, 5)).toBe('--');
    });
});

describe('formatPerpsPnlUsdc', () => {
    it('preserves the semantic sign after rounding', () => {
        expect(formatPerpsPnlUsdc('-0.004')).toBe('-0.00 USDC');
        expect(formatPerpsPnlUsdc('0')).toBe('0.00 USDC');
        expect(formatPerpsPnlUsdc('0.004')).toBe('+0.00 USDC');
    });

    it('formats unavailable values as a USDC placeholder', () => {
        expect(formatPerpsPnlUsdc(undefined)).toBe('-- USDC');
    });
});
