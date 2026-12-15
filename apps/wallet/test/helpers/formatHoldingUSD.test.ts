import { describe, expect, it } from 'vitest';

import { formatHoldingUSD } from '#/helpers/formatHoldingUSD.js';

describe('formatHoldingUSD', () => {
    it('formats positive holdings valued below $0.01 as "<$0.01"', () => {
        expect(formatHoldingUSD(0.0099, 1)).toBe('<$0.01');
        expect(formatHoldingUSD('0.0005', '0.0005')).toBe('<$0.01');
        expect(formatHoldingUSD('2e-7', '2')).toBe('<$0.01');
    });

    it('formats positive holdings with zero or missing USD value as "<$0.01"', () => {
        expect(formatHoldingUSD(0, 2)).toBe('<$0.01');
        expect(formatHoldingUSD('0', '5')).toBe('<$0.01');
        expect(formatHoldingUSD('', '2')).toBe('<$0.01');
        expect(formatHoldingUSD(Number.NaN, 1)).toBe('<$0.01');
        expect(formatHoldingUSD(undefined, '1e-18')).toBe('<$0.01');
        expect(formatHoldingUSD(null, 0.001)).toBe('<$0.01');
    });

    it('keeps zero and missing holdings as "$0"', () => {
        expect(formatHoldingUSD(0, 0)).toBe('$0');
        expect(formatHoldingUSD('0', '0')).toBe('$0');
        expect(formatHoldingUSD(0, undefined)).toBe('$0');
        expect(formatHoldingUSD(undefined, 0)).toBe('$0');
        expect(formatHoldingUSD('', '')).toBe('$0');
    });

    it('formats holdings at or above $0.01 via formatTokenUSD', () => {
        expect(formatHoldingUSD(0.01, 1)).toBe('$0.01');
        expect(formatHoldingUSD(1.17, 1.17)).toBe('$1.17');
        expect(formatHoldingUSD(1234.567, 1)).toBe('$1,234.56');
    });
});
