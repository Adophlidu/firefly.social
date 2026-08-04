import { describe, expect, it } from 'vitest';

import { getPerpsLeveragePositionLimit } from '@/components/Perps/getPerpsLeveragePositionLimit.js';

describe('getPerpsLeveragePositionLimit', () => {
    const ethMarginTiers = [
        { lowerBound: '0.0', maxLeverage: 25 },
        { lowerBound: '100000000.0', maxLeverage: 15 },
    ];

    it.each([25, 20, 16])('limits ETH to 100M USDC at %sx leverage', (leverage) => {
        expect(getPerpsLeveragePositionLimit(ethMarginTiers, leverage)).toBe('100000000.0');
    });

    it.each([15, 10, 1])('does not show an ETH position limit at %sx leverage', (leverage) => {
        expect(getPerpsLeveragePositionLimit(ethMarginTiers, leverage)).toBeUndefined();
    });

    it('selects the first boundary whose tier does not support the leverage', () => {
        const marginTiers = [
            { lowerBound: '0.0', maxLeverage: 25 },
            { lowerBound: '100000000.0', maxLeverage: 15 },
            { lowerBound: '200000000.0', maxLeverage: 10 },
        ];

        expect(getPerpsLeveragePositionLimit(marginTiers, 20)).toBe('100000000.0');
        expect(getPerpsLeveragePositionLimit(marginTiers, 15)).toBe('200000000.0');
        expect(getPerpsLeveragePositionLimit(marginTiers, 10)).toBeUndefined();
    });

    it('does not show a limit without a tier transition', () => {
        expect(getPerpsLeveragePositionLimit([{ lowerBound: '0.0', maxLeverage: 20 }], 20)).toBeUndefined();
        expect(getPerpsLeveragePositionLimit(undefined, 20)).toBeUndefined();
    });
});
