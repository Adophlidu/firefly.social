import { describe, expect, it } from 'vitest';

import { parsePerpsUsdcAmount } from '#/helpers/perpsUsdcAmount.js';

describe('parsePerpsUsdcAmount', () => {
    it('converts decimal USDC into raw units with 8 decimals', () => {
        expect(parsePerpsUsdcAmount('10')).toBe('1000000000');
        expect(parsePerpsUsdcAmount('12.5')).toBe('1250000000');
        expect(parsePerpsUsdcAmount('0.00000001')).toBe('1');
    });

    it('strips grouping commas', () => {
        expect(parsePerpsUsdcAmount('1,234.5')).toBe('123450000000');
    });

    it('rejects amounts beyond 8 decimals, zero, negative and garbage', () => {
        expect(parsePerpsUsdcAmount('0.000000001')).toBeNull();
        expect(parsePerpsUsdcAmount('0')).toBeNull();
        expect(parsePerpsUsdcAmount('-5')).toBeNull();
        expect(parsePerpsUsdcAmount('abc')).toBeNull();
        expect(parsePerpsUsdcAmount('')).toBeNull();
    });
});
