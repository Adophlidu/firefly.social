import { describe, expect, test } from 'vitest';

import { computePerpsExposure } from '#/helpers/perps/computePerpsExposure.js';

function position(szi: string, positionValue: string, marginUsed = '0') {
    return { szi, positionValue, marginUsed };
}

describe('computePerpsExposure', () => {
    test('splits open notional by side and leans on the bigger one', () => {
        const exposure = computePerpsExposure([position('-2', '600', '60'), position('1', '400', '40')], 500);

        expect(exposure.longNotional).toBe(400);
        expect(exposure.shortNotional).toBe(600);
        expect(exposure.longShare).toBe(0.4);
        expect(exposure.bias).toBe('bearish');
    });

    test('measures leverage and margin usage against the account value', () => {
        const exposure = computePerpsExposure([position('3', '3000', '300')], 1000);

        expect(exposure.leverage).toBe(3);
        expect(exposure.marginUsage).toBe(0.3);
        expect(exposure.freeMargin).toBe(700);
    });

    test.each([
        [1, 'very-bullish'],
        [0.7, 'bullish'],
        [0.5, 'neutral'],
        [0.3, 'bearish'],
        [0, 'very-bearish'],
    ] as const)('a long share of %s is %s', (longShare, bias) => {
        const exposure = computePerpsExposure([
            position('1', String(longShare * 100)),
            position('-1', String((1 - longShare) * 100)),
        ]);

        expect(exposure.bias).toBe(bias);
    });

    test('has no bias or ratios without positions or equity', () => {
        expect(computePerpsExposure([], 1000)).toMatchObject({ longShare: undefined, bias: undefined, leverage: 0 });
        expect(computePerpsExposure([position('1', '100', '10')])).toMatchObject({
            leverage: undefined,
            marginUsage: undefined,
            freeMargin: undefined,
        });
    });
});
