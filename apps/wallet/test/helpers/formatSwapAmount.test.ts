import { describe, expect, it } from 'vitest';

import {
    formatGasEstimate,
    formatPlatformFee,
    formatPriceImpact,
    isHighPriceImpact,
} from '../../src/helpers/swap/formatSwapAmount.js';

describe('swap review formatting', () => {
    it('keeps network and platform fee values explicit when data is missing', () => {
        expect(formatGasEstimate(1.25)).toBe('~$1.25');
        expect(formatGasEstimate(0)).toBe('~$0');
        expect(formatGasEstimate(undefined)).toBe('--');
        expect(formatPlatformFee(0.35)).toBe('$0.35');
        expect(formatPlatformFee(undefined)).toBe('--');
        expect(formatPlatformFee(undefined, 0.05)).toBe('0.05%');
    });

    it('formats price impact and flags high-impact quotes', () => {
        expect(formatPriceImpact('-0.421')).toBe('-0.42%');
        expect(formatPriceImpact('5%')).toBe('5.00%');
        expect(formatPriceImpact(undefined)).toBe('--');
        expect(formatPriceImpact('invalid')).toBe('--');
        expect(isHighPriceImpact('-5')).toBe(true);
        expect(isHighPriceImpact('4.99')).toBe(false);
        expect(isHighPriceImpact(undefined)).toBe(false);
    });
});
